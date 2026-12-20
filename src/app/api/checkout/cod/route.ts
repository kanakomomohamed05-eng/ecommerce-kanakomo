import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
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

const codSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(6),
  currency: z.enum(["XOF", "EUR", "USD"]).default("XOF"),
  couponCode: z.string().max(40).nullable().optional(),
  shippingAddress: z.object({
    line1: z.string().min(3),
    line2: z.string().optional(),
    city: z.string().min(2),
    postal_code: z.string().min(2),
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
    const body = await request.json();
    const parsed = codSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Veuillez renseigner votre numéro de téléphone (pour le livreur) et votre adresse complète.",
        },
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
            "Veuillez vous connecter (ou créer un compte en 15 secondes) pour commander en Paiement à la livraison.",
        },
        { status: 401 }
      );
    }

    const productIds = items.map((i) => i.productId);
    const { data: productsData } = await dbClient
      .from("shop_products")
      .select("*")
      .in("id", productIds)
      .eq("is_active", true);

    if (!productsData || productsData.length === 0) {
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
      const availableStock = variant ? variant.stock : product.stock;
      const unitEurCents = variant ? variant.price_cents : product.price_cents;

      if (availableStock < item.quantity) {
        return NextResponse.json(
          { error: `Stock insuffisant pour ${product.name}.` },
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
    const convertedTotal = Math.max(
      0,
      convertedSubtotal - convertedDiscount + convertedShipping
    );

    const orderNumber = `KNC-${new Date().getFullYear()}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    const { data: order, error: orderError } = await dbClient
      .from("shop_orders")
      .insert({
        order_number: orderNumber,
        user_id: user?.id ?? null,
        customer_email: customerEmail,
        customer_name: customerName,
        customer_phone: customerPhone,
        shipping_address: shippingAddress,
        status: "pending",
        subtotal_cents: convertedSubtotal,
        shipping_cents: convertedShipping,
        discount_cents: convertedDiscount,
        coupon_code: appliedCouponCode,
        total_cents: convertedTotal,
        currency: targetCurrency,
        payment_provider: "cod",
        payment_channel: "CASH_ON_DELIVERY",
      })
      .select()
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer votre commande." },
        { status: 500 }
      );
    }

    await dbClient.from("shop_order_items").insert(
      orderItemsPayload.map((oi) => ({
        ...oi,
        order_id: order.id,
      }))
    );

    // Notify admin (Mohamed Kanakomo) + customer
    const formattedTotal = formatPrice(convertedTotal, targetCurrency);
    await Promise.all([
      dispatchNotification({
        audience: "admin",
        kind: "order",
        title: `Nouvelle commande Cash ${orderNumber}`,
        body: `${customerName} (${customerPhone}) • ${formattedTotal} à régler à la livraison.`,
        url: "/admin",
      }),
      user?.id
        ? dispatchNotification(
            {
              audience: "user",
              userId: user.id,
              kind: "order",
              title: `Commande ${orderNumber} enregistrée`,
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
    });
  } catch (err) {
    console.error("COD checkout error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la validation de la commande." },
      { status: 500 }
    );
  }
}
