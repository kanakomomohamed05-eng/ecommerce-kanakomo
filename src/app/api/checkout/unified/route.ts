import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import {
  convertEurCentsToUnitAmount,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
  formatPrice,
} from "@/lib/format";
import { evaluateCoupon } from "@/lib/coupons";
import { dispatchNotification } from "@/lib/notifications";
import { sendOrderConfirmationEmail } from "@/lib/email";
import type {
  ShopCoupon,
  ShopProduct,
  ShopProductVariant,
  SupportedCurrency,
} from "@/types/shop";

const unifiedCheckoutSchema = z.object({
  channel: z.enum([
    "CASH_ON_DELIVERY",
    "STRIPE_CARD",
    "ORANGE_MONEY",
    "WAVE",
    "MOBICASH",
  ]),
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().optional().default(""),
  currency: z.enum(["XOF", "EUR", "USD"]).default("XOF"),
  couponCode: z.string().max(40).nullable().optional(),
  shippingAddress: z.object({
    line1: z.string().min(2),
    line2: z.string().optional(),
    city: z.string().min(2),
    postal_code: z.string().min(1).default("1000"),
    country: z.string().min(2),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = unifiedCheckoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Veuillez vérifier vos coordonnées (nom, email et adresse complète de livraison).",
        },
        { status: 400 }
      );
    }

    const {
      channel,
      customerName,
      customerEmail,
      customerPhone,
      currency,
      couponCode,
      shippingAddress,
      items,
    } = parsed.data;

    const isMobileMoney =
      channel === "ORANGE_MONEY" ||
      channel === "WAVE" ||
      channel === "MOBICASH";

    if ((isMobileMoney || channel === "CASH_ON_DELIVERY") && customerPhone.trim().length < 6) {
      return NextResponse.json(
        {
          error:
            "Veuillez indiquer votre numéro de téléphone pour le paiement Mobile Money ou le livreur.",
        },
        { status: 400 }
      );
    }

    const targetCurrency: SupportedCurrency = isMobileMoney ? "XOF" : currency;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const serviceClient = createServiceRoleClient();
    const dbClient = serviceClient ?? supabase;

    if (!user && !serviceClient) {
      return NextResponse.json(
        {
          error:
            "Veuillez vous connecter ou créer votre compte client en 15 secondes pour valider votre commande.",
        },
        { status: 401 }
      );
    }

    // 1. Validate products & variants from Supabase
    const productIds = items.map((i) => i.productId);
    const { data: productsData, error: prodError } = await dbClient
      .from("shop_products")
      .select("*")
      .in("id", productIds)
      .eq("is_active", true);

    if (prodError || !productsData || productsData.length === 0) {
      return NextResponse.json(
        { error: "Impossible de vérifier les produits du panier." },
        { status: 400 }
      );
    }

    const productsMap = new Map(
      (productsData as ShopProduct[]).map((p) => [p.id, p])
    );

    const variantIds = items
      .map((i) => i.variantId)
      .filter((id): id is string => Boolean(id));
    const variantsMap = new Map<string, ShopProductVariant>();
    if (variantIds.length > 0) {
      const { data: vData } = await dbClient
        .from("shop_product_variants")
        .select("*")
        .in("id", variantIds);
      for (const v of (vData ?? []) as ShopProductVariant[]) {
        variantsMap.set(v.id, v);
      }
    }

    let subtotalEurCents = 0;
    const orderItemsPayload: Array<{
      product_id: string;
      variant_id: string | null;
      variant_label: string | null;
      product_name: string;
      product_image: string;
      unit_price_cents: number;
      quantity: number;
    }> = [];

    for (const item of items) {
      const product = productsMap.get(item.productId);
      if (!product) {
        return NextResponse.json(
          { error: "Un produit du panier n'est plus disponible." },
          { status: 400 }
        );
      }

      const variant = item.variantId
        ? variantsMap.get(item.variantId) ?? null
        : null;

      if (item.variantId && (!variant || variant.product_id !== product.id)) {
        return NextResponse.json(
          { error: `Variante invalide pour ${product.name}.` },
          { status: 400 }
        );
      }

      const availableStock = variant ? variant.stock : product.stock;
      const unitEurCents = variant ? variant.price_cents : product.price_cents;

      if (availableStock < item.quantity) {
        return NextResponse.json(
          {
            error: `Stock insuffisant pour ${product.name} (${availableStock} restant(s)).`,
          },
          { status: 400 }
        );
      }

      subtotalEurCents += unitEurCents * item.quantity;
      orderItemsPayload.push({
        product_id: product.id,
        variant_id: variant?.id ?? null,
        variant_label: variant?.label ?? null,
        product_name: product.name,
        product_image: product.image_url,
        unit_price_cents: convertEurCentsToUnitAmount(
          unitEurCents,
          targetCurrency
        ),
        quantity: item.quantity,
      });
    }

    // 2. Validate promo coupon server-side
    let appliedCouponCode: string | null = null;
    let discountEurCents = 0;
    if (couponCode?.trim()) {
      const normalized = couponCode.trim().toUpperCase();
      const { data: couponRow } = await dbClient
        .from("shop_coupons")
        .select("*")
        .eq("code", normalized)
        .maybeSingle();
      const evalRes = evaluateCoupon(
        couponRow as ShopCoupon | null,
        subtotalEurCents
      );
      if (!evalRes.valid) {
        return NextResponse.json(
          { error: evalRes.error || "Code promo invalide." },
          { status: 400 }
        );
      }
      appliedCouponCode = normalized;
      discountEurCents = evalRes.discountCents;
    }

    const shippingEurCents =
      subtotalEurCents >= FREE_SHIPPING_THRESHOLD_CENTS
        ? 0
        : STANDARD_SHIPPING_CENTS;

    const convertedSubtotal = orderItemsPayload.reduce(
      (s, i) => s + i.unit_price_cents * i.quantity,
      0
    );
    const convertedDiscount = convertEurCentsToUnitAmount(
      discountEurCents,
      targetCurrency
    );
    const convertedShipping = convertEurCentsToUnitAmount(
      shippingEurCents,
      targetCurrency
    );
    let convertedTotal = Math.max(
      0,
      convertedSubtotal - convertedDiscount + convertedShipping
    );

    // For XOF Mobile Money gateways, round up cleanly to multiple of 5 FCFA
    if (targetCurrency === "XOF" && isMobileMoney) {
      convertedTotal = Math.max(100, Math.ceil(convertedTotal / 5) * 5);
    }

    const cinetpayApiKey = process.env.CINETPAY_API_KEY?.trim();
    const cinetpaySiteId = process.env.CINETPAY_SITE_ID?.trim();
    const hasCinetPay = Boolean(cinetpayApiKey && cinetpaySiteId);
    const stripe = getStripe();

    const providerLabel =
      channel === "CASH_ON_DELIVERY"
        ? "cod"
        : hasCinetPay && (isMobileMoney || !stripe)
          ? "cinetpay"
          : channel === "STRIPE_CARD" && stripe
            ? "stripe"
            : "unified_direct";

    const orderNumber = `KN-${new Date().getFullYear()}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    // 3. Create authoritative order + items in Supabase
    const { data: order, error: orderError } = await dbClient
      .from("shop_orders")
      .insert({
        order_number: orderNumber,
        user_id: user?.id ?? null,
        customer_email: customerEmail,
        customer_name: customerName,
        customer_phone: customerPhone.trim() || null,
        shipping_address: shippingAddress,
        status: "pending",
        subtotal_cents: convertedSubtotal,
        shipping_cents: convertedShipping,
        discount_cents: convertedDiscount,
        coupon_code: appliedCouponCode,
        total_cents: convertedTotal,
        currency: targetCurrency,
        payment_provider: providerLabel,
        payment_channel: channel,
      })
      .select()
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer votre commande." },
        { status: 500 }
      );
    }

    const { error: itemsError } = await dbClient
      .from("shop_order_items")
      .insert(
        orderItemsPayload.map((oi) => ({
          ...oi,
          order_id: order.id,
        }))
      );

    if (itemsError) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer les articles de la commande." },
        { status: 500 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      request.headers.get("origin") ||
      "https://www.luxebeaute-diverscosmetique-kanakomo.com";

    const formattedTotal = formatPrice(convertedTotal, targetCurrency);

    // 4A. CASH ON DELIVERY -> Immediate confirmation
    if (channel === "CASH_ON_DELIVERY") {
      await Promise.all([
        dispatchNotification({
          audience: "admin",
          kind: "order",
          title: `Commande Cash ${orderNumber}`,
          body: `${customerName} (${customerPhone}) • ${formattedTotal} à la livraison.`,
          url: "/admin",
        }),
        user?.id
          ? dispatchNotification(
              {
                audience: "user",
                userId: user.id,
                kind: "order",
                title: `Commande ${orderNumber} confirmée`,
                body: `Paiement à la livraison (${formattedTotal}). Mohamed Kanakomo prépare votre colis !`,
                url: "/account",
              },
              true
            )
          : Promise.resolve(),
        sendOrderConfirmationEmail({
          to: customerEmail,
          customerName,
          orderNumber,
          totalCents: convertedTotal,
          currency: targetCurrency,
        }),
      ]);

      return NextResponse.json({
        url: `/checkout/success?order=${encodeURIComponent(orderNumber)}&provider=cod&amount=${convertedTotal}&currency=${targetCurrency}`,
        orderNumber,
        provider: "cod",
      });
    }

    // 4B. CINETPAY ALL-IN-ONE API (handles Orange Money, Wave, Mobicash AND Credit/Prepaid Cards in ONE API!)
    if (hasCinetPay && (isMobileMoney || (channel === "STRIPE_CARD" && !stripe))) {
      try {
        const xofAmount =
          targetCurrency === "XOF"
            ? convertedTotal
            : Math.max(
                100,
                Math.ceil(convertEurCentsToUnitAmount(subtotalEurCents - discountEurCents + shippingEurCents, "XOF") / 5) * 5
              );

        const cinetpayRes = await fetch(
          "https://api-checkout.cinetpay.com/v2/payment",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              apikey: cinetpayApiKey,
              site_id: cinetpaySiteId,
              transaction_id: orderNumber,
              amount: xofAmount,
              currency: "XOF",
              description: `Commande ${orderNumber} Kanakomo Beauté (${channel})`,
              customer_name: customerName,
              customer_surname: customerName,
              customer_email: customerEmail,
              customer_phone_number: customerPhone || "+22364272918",
              customer_address: shippingAddress.line1,
              customer_city: shippingAddress.city,
              customer_country: "ML",
              customer_zip_code: shippingAddress.postal_code || "1000",
              notify_url: `${origin}/api/webhooks/cinetpay`,
              return_url: `${origin}/checkout/success?order=${encodeURIComponent(orderNumber)}&provider=cinetpay&amount=${xofAmount}&currency=XOF`,
              channels:
                channel === "STRIPE_CARD" ? "ALL" : "MOBILE_MONEY",
              metadata: JSON.stringify({
                order_id: order.id,
                channel,
              }),
            }),
          }
        );

        const cinetpayJson = await cinetpayRes.json();
        if (cinetpayJson?.code === "201" && cinetpayJson?.data?.payment_url) {
          return NextResponse.json({
            url: cinetpayJson.data.payment_url,
            orderNumber,
            provider: "cinetpay",
          });
        }
        console.warn(
          "CinetPay fallback to built-in portal:",
          cinetpayJson?.description
        );
      } catch (cpErr) {
        console.warn("CinetPay unreachable, falling back to portal:", cpErr);
      }
    }

    // 4C. STRIPE CARD / PREPAID CARD / APPLE PAY (3D Secure)
    if (channel === "STRIPE_CARD" && stripe) {
      const stripeCurrency = targetCurrency.toLowerCase();
      const lineItems = orderItemsPayload.map((item) => ({
        price_data: {
          currency: stripeCurrency,
          unit_amount: item.unit_price_cents,
          product_data: {
            name: item.variant_label
              ? `${item.product_name} — ${item.variant_label}`
              : item.product_name,
            images: item.product_image ? [item.product_image] : [],
          },
        },
        quantity: item.quantity,
      }));

      if (convertedShipping > 0) {
        lineItems.push({
          price_data: {
            currency: stripeCurrency,
            unit_amount: convertedShipping,
            product_data: {
              name: "Livraison Rapide 24/48h",
              images: [],
            },
          },
          quantity: 1,
        });
      }

      let stripeDiscounts: Array<{ coupon: string }> | undefined;
      if (convertedDiscount > 0 && appliedCouponCode) {
        const stripeCoupon = await stripe.coupons.create({
          amount_off: convertedDiscount,
          currency: stripeCurrency,
          duration: "once",
          name: appliedCouponCode,
        });
        stripeDiscounts = [{ coupon: stripeCoupon.id }];
      }

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_options: {
          card: {
            request_three_d_secure: "automatic",
          },
        },
        billing_address_collection: "auto",
        customer_email: customerEmail,
        line_items: lineItems,
        discounts: stripeDiscounts,
        metadata: {
          order_id: order.id,
          order_number: orderNumber,
          coupon_code: appliedCouponCode ?? "",
        },
        success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/checkout/cancel?order=${encodeURIComponent(orderNumber)}`,
      });

      if (serviceClient) {
        await serviceClient
          .from("shop_orders")
          .update({ stripe_checkout_session_id: session.id })
          .eq("id", order.id);
      }

      if (session.url) {
        return NextResponse.json({
          url: session.url,
          orderNumber,
          provider: "stripe",
        });
      }
    }

    // 4D. BUILT-IN UNIFIED PAYMENT PORTAL (Zero-error guarantee for Orange Money, Wave, Mobicash & Direct Card!)
    await dispatchNotification({
      audience: "admin",
      kind: "order",
      title: `Paiement ${channel} en cours • ${orderNumber}`,
      body: `${customerName} (${customerPhone || customerEmail}) • ${formattedTotal}`,
      url: "/admin",
    });

    return NextResponse.json({
      url: `/checkout/pay/${encodeURIComponent(orderNumber)}?channel=${encodeURIComponent(channel)}&amount=${convertedTotal}&currency=${targetCurrency}`,
      orderNumber,
      provider: "unified_direct",
    });
  } catch (err) {
    console.error("Unified checkout error:", err);
    return NextResponse.json(
      { error: "Erreur lors de l'initialisation du paiement unifié." },
      { status: 500 }
    );
  }
}
