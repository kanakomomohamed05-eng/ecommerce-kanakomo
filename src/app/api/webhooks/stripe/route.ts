import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { syncOrderToFactureApp } from "@/lib/invoice-sync";
import { dispatchNotification } from "@/lib/notifications";
import { formatPrice } from "@/lib/format";

export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook non configuré." },
      { status: 500 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "En-tête stripe-signature manquant." },
      { status: 400 }
    );
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Invalid Stripe webhook signature:", err);
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  }

  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    console.error("SUPABASE_SERVICE_ROLE_KEY is required for Stripe webhooks.");
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY manquant." },
      { status: 500 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.order_id;

    if (orderId) {
      // Mark order as paid (only once if still pending, for idempotency)
      const { data: paidOrder } = await serviceClient
        .from("shop_orders")
        .update({
          status: "paid",
          stripe_checkout_session_id: session.id,
          stripe_payment_intent_id:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
        })
        .eq("id", orderId)
        .eq("status", "pending")
        .select()
        .maybeSingle();

      if (!paidOrder) {
        return NextResponse.json({ received: true });
      }

      // Increment coupon usage count if a promo code was used
      const couponCode = session.metadata?.coupon_code;
      if (couponCode) {
        const { data: couponRow } = await serviceClient
          .from("shop_coupons")
          .select("id, used_count")
          .eq("code", couponCode)
          .maybeSingle();
        if (couponRow) {
          await serviceClient
            .from("shop_coupons")
            .update({ used_count: couponRow.used_count + 1 })
            .eq("id", couponRow.id);
        }
      }

      // Send order confirmation email (Resend), sync invoice & dispatch notifications
      if (paidOrder) {
        const formattedTotal = formatPrice(
          paidOrder.total_cents,
          paidOrder.currency || "EUR"
        );
        await Promise.all([
          sendOrderConfirmationEmail({
            to: paidOrder.customer_email,
            customerName: paidOrder.customer_name,
            orderNumber: paidOrder.order_number,
            totalCents: paidOrder.total_cents,
            currency: paidOrder.currency,
          }),
          syncOrderToFactureApp(paidOrder.id),
          dispatchNotification(
            {
              audience: "admin",
              kind: "order",
              title: `Commande payée ${paidOrder.order_number}`,
              body: `${paidOrder.customer_name} a réglé ${formattedTotal} par carte bancaire.`,
              url: "/admin",
            },
            true
          ),
          ...(paidOrder.user_id
            ? [
                dispatchNotification(
                  {
                    audience: "user",
                    userId: paidOrder.user_id,
                    kind: "order",
                    title: `Paiement validé — ${paidOrder.order_number}`,
                    body: `Merci ${paidOrder.customer_name} ! Votre commande de ${formattedTotal} est en cours de préparation.`,
                    url: "/account",
                  },
                  true
                ),
              ]
            : []),
        ]);
      }

      // Decrement stock for each order item (variant stock when applicable)
      const { data: orderItems } = await serviceClient
        .from("shop_order_items")
        .select("product_id, variant_id, quantity")
        .eq("order_id", orderId);

      if (orderItems) {
        for (const item of orderItems) {
          if (item.variant_id) {
            const { data: variant } = await serviceClient
              .from("shop_product_variants")
              .select("stock")
              .eq("id", item.variant_id)
              .maybeSingle();

            if (variant) {
              await serviceClient
                .from("shop_product_variants")
                .update({ stock: Math.max(0, variant.stock - item.quantity) })
                .eq("id", item.variant_id);
            }
          } else if (item.product_id) {
            const { data: prod } = await serviceClient
              .from("shop_products")
              .select("stock")
              .eq("id", item.product_id)
              .maybeSingle();

            if (prod) {
              await serviceClient
                .from("shop_products")
                .update({ stock: Math.max(0, prod.stock - item.quantity) })
                .eq("id", item.product_id);
            }
          }
        }
      }
    }
  } else if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.order_id;
    if (orderId) {
      await serviceClient
        .from("shop_orders")
        .update({ status: "cancelled" })
        .eq("id", orderId)
        .eq("status", "pending");
    }
  }

  return NextResponse.json({ received: true });
}
