import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import {
  convertEurCentsToUnitAmount,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
} from "@/lib/format";
import { evaluateCoupon } from "@/lib/coupons";
import type { ShopCoupon, ShopProduct, ShopProductVariant } from "@/types/shop";

const mobileMoneySchema = z.object({
  channel: z.enum(["ORANGE_MONEY", "WAVE", "MOBICASH"]),
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(6),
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
    const apiKey = process.env.CINETPAY_API_KEY?.trim();
    const siteId = process.env.CINETPAY_SITE_ID?.trim();

    if (!apiKey || !siteId) {
      return NextResponse.json(
        {
          error:
            "API Mobile Money (CinetPay : Orange Money, Wave & Mobicash) non encore configurée. Ajoutez CINETPAY_API_KEY et CINETPAY_SITE_ID dans vos variables d'environnement.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = mobileMoneySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Veuillez renseigner votre numéro de téléphone Mobile Money et tous les champs de livraison.",
        },
        { status: 400 }
      );
    }

    const {
      channel,
      customerName,
      customerEmail,
      customerPhone,
      couponCode,
      shippingAddress,
      items,
    } = parsed.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const serviceClient = createServiceRoleClient();
    const dbClient = serviceClient ?? supabase;

    if (!user && !serviceClient) {
      return NextResponse.json(
        { error: "Veuillez vous connecter pour payer par Mobile Money." },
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
        unit_price_cents: convertEurCentsToUnitAmount(unitEurCents, "XOF"),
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

    const subtotalXof = orderItemsPayload.reduce(
      (s, i) => s + i.unit_price_cents * i.quantity,
      0
    );
    const discountXof = convertEurCentsToUnitAmount(discountEurCents, "XOF");
    const shippingXof = convertEurCentsToUnitAmount(shippingEurCents, "XOF");
    // CinetPay requires XOF amount to be a multiple of 5
    const rawTotalXof = Math.max(100, subtotalXof - discountXof + shippingXof);
    const totalXof = Math.ceil(rawTotalXof / 5) * 5;

    const orderNumber = `KNM-${new Date().getFullYear()}-${Math.floor(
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
        subtotal_cents: subtotalXof,
        shipping_cents: shippingXof,
        discount_cents: discountXof,
        coupon_code: appliedCouponCode,
        total_cents: totalXof,
        currency: "XOF",
        payment_provider: "cinetpay",
        payment_channel: channel,
      })
      .select()
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer la commande Mobile Money." },
        { status: 500 }
      );
    }

    await dbClient.from("shop_order_items").insert(
      orderItemsPayload.map((oi) => ({
        ...oi,
        order_id: order.id,
      }))
    );

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      request.headers.get("origin") ||
      "http://localhost:3000";

    const cinetpayRes = await fetch(
      "https://api-checkout.cinetpay.com/v2/payment",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apikey: apiKey,
          site_id: siteId,
          transaction_id: orderNumber,
          amount: totalXof,
          currency: "XOF",
          description: `Commande ${orderNumber} Kanakomo Beauté (${channel})`,
          customer_name: customerName,
          customer_surname: customerName,
          customer_email: customerEmail,
          customer_phone_number: customerPhone,
          customer_address: shippingAddress.line1,
          customer_city: shippingAddress.city,
          customer_country: "ML",
          customer_zip_code: shippingAddress.postal_code,
          notify_url: `${origin}/api/webhooks/cinetpay`,
          return_url: `${origin}/checkout/success?order=${encodeURIComponent(orderNumber)}&provider=cinetpay`,
          channels: "MOBILE_MONEY",
          metadata: JSON.stringify({
            order_id: order.id,
            channel,
          }),
        }),
      }
    );

    const cinetpayJson = await cinetpayRes.json();

    if (cinetpayJson?.code !== "201" || !cinetpayJson?.data?.payment_url) {
      console.error("CinetPay error:", cinetpayJson);
      return NextResponse.json(
        {
          error:
            cinetpayJson?.description ||
            "Impossible d'initialiser le paiement Mobile Money.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      url: cinetpayJson.data.payment_url,
      orderNumber,
    });
  } catch (err) {
    console.error("Mobile Money checkout error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la création du paiement Mobile Money." },
      { status: 500 }
    );
  }
}
