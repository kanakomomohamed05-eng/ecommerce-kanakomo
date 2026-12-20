import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import {
  convertEurCentsToUnitAmount,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
} from "@/lib/format";
import type {
  ShopCoupon,
  ShopProduct,
  ShopProductVariant,
  SupportedCurrency,
} from "@/types/shop";
import { evaluateCoupon } from "@/lib/coupons";

const checkoutSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().optional(),
  currency: z.enum(["XOF", "EUR", "USD"]).default("XOF"),
  couponCode: z.string().max(40).nullable().optional(),
  shippingAddress: z.object({
    line1: z.string().min(3),
    line2: z.string().optional(),
    city: z.string().min(2),
    postal_code: z.string().min(3),
    country: z.string().min(2),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  try {
    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json(
        {
          error:
            "Stripe n'est pas encore configuré. Ajoutez STRIPE_SECRET_KEY dans .env.local.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données de commande invalides. Vérifiez tous les champs." },
        { status: 400 }
      );
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      currency,
      couponCode,
      shippingAddress,
      items,
    } = parsed.data;
    const targetCurrency: SupportedCurrency = currency;
    const stripeCurrency = targetCurrency.toLowerCase();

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
            "Veuillez vous connecter avant de commander (ou configurer SUPABASE_SERVICE_ROLE_KEY pour le paiement invité).",
        },
        { status: 401 }
      );
    }

    // Fetch authoritative products from database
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

    // Fetch any requested variants
    const variantIds = items
      .map((i) => i.variantId)
      .filter((id): id is string => Boolean(id));

    const variantsMap = new Map<string, ShopProductVariant>();
    if (variantIds.length > 0) {
      const { data: variantsData } = await dbClient
        .from("shop_product_variants")
        .select("*")
        .in("id", variantIds);

      if (variantsData) {
        for (const v of variantsData as ShopProductVariant[]) {
          variantsMap.set(v.id, v);
        }
      }
    }

    let subtotalCents = 0;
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
      const unitPriceCents = variant ? variant.price_cents : product.price_cents;

      if (availableStock < item.quantity) {
        return NextResponse.json(
          {
            error: `Stock insuffisant pour ${product.name}${variant ? ` (${variant.label})` : ""} (${availableStock} disponible(s)).`,
          },
          { status: 400 }
        );
      }

      subtotalCents += unitPriceCents * item.quantity;
      orderItemsPayload.push({
        product_id: product.id,
        variant_id: variant?.id ?? null,
        variant_label: variant?.label ?? null,
        product_name: product.name,
        product_image: product.image_url,
        unit_price_cents: unitPriceCents,
        quantity: item.quantity,
      });
    }

    // Validate coupon server-side if provided
    let appliedCouponCode: string | null = null;
    let discountCents = 0;
    if (couponCode?.trim()) {
      const normalizedCode = couponCode.trim().toUpperCase();
      const { data: couponData } = await dbClient
        .from("shop_coupons")
        .select("*")
        .eq("code", normalizedCode)
        .maybeSingle();

      const evalResult = evaluateCoupon(
        couponData as ShopCoupon | null,
        subtotalCents
      );
      if (!evalResult.valid) {
        return NextResponse.json(
          { error: evalResult.error || "Code promo invalide." },
          { status: 400 }
        );
      }
      appliedCouponCode = normalizedCode;
      discountCents = evalResult.discountCents;
    }

    const shippingEurCents =
      subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
        ? 0
        : STANDARD_SHIPPING_CENTS;

    // Convert all amounts to target currency smallest unit (whole Francs for XOF, cents for EUR/USD)
    const convertedItems = orderItemsPayload.map((item) => ({
      ...item,
      unit_price_cents: convertEurCentsToUnitAmount(
        item.unit_price_cents,
        targetCurrency
      ),
    }));
    const convertedSubtotal = convertedItems.reduce(
      (sum, item) => sum + item.unit_price_cents * item.quantity,
      0
    );
    const convertedDiscount = convertEurCentsToUnitAmount(
      discountCents,
      targetCurrency
    );
    const convertedShipping = convertEurCentsToUnitAmount(
      shippingEurCents,
      targetCurrency
    );
    const convertedTotal = Math.max(
      0,
      convertedSubtotal - convertedDiscount + convertedShipping
    );

    const orderNumber = `KN-${new Date().getFullYear()}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    // Create pending order in Supabase
    const { data: order, error: orderError } = await dbClient
      .from("shop_orders")
      .insert({
        order_number: orderNumber,
        user_id: user?.id ?? null,
        customer_email: customerEmail,
        customer_name: customerName,
        customer_phone: customerPhone || null,
        shipping_address: shippingAddress,
        status: "pending",
        subtotal_cents: convertedSubtotal,
        shipping_cents: convertedShipping,
        discount_cents: convertedDiscount,
        coupon_code: appliedCouponCode,
        total_cents: convertedTotal,
        currency: targetCurrency,
      })
      .select()
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer la commande." },
        { status: 500 }
      );
    }

    const { error: itemsError } = await dbClient.from("shop_order_items").insert(
      convertedItems.map((oi) => ({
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
      "http://localhost:3000";

    const lineItems = convertedItems.map((item) => ({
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

    // Save Stripe session ID on the order if service role is available
    if (serviceClient) {
      await serviceClient
        .from("shop_orders")
        .update({ stripe_checkout_session_id: session.id })
        .eq("id", order.id);
    }

    return NextResponse.json({
      url: session.url,
      orderNumber,
    });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la création de la session Stripe." },
      { status: 500 }
    );
  }
}
