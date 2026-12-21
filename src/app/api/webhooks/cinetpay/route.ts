import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { syncOrderToFactureApp } from "@/lib/invoice-sync";
import { dispatchNotification } from "@/lib/notifications";
import { formatPrice } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.CINETPAY_API_KEY?.trim();
    const siteId = process.env.CINETPAY_SITE_ID?.trim();
    const serviceClient = createServiceRoleClient();

    if (!apiKey || !siteId || !serviceClient) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }

    const contentType = request.headers.get("content-type") || "";
    let transactionId = "";
    if (contentType.includes("application/json")) {
      const json = await request.json();
      transactionId = json.cpm_trans_id || json.transaction_id || "";
    } else {
      const form = await request.formData();
      transactionId = String(form.get("cpm_trans_id") || "");
    }

    if (!transactionId) {
      return NextResponse.json({ error: "Missing cpm_trans_id" }, { status: 400 });
    }

    // Authoritative verification with CinetPay API
    const verifyRes = await fetch(
      "https://api-checkout.cinetpay.com/v2/payment/check",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apikey: apiKey,
          site_id: siteId,
          transaction_id: transactionId,
        }),
      }
    );

    const verifyJson = await verifyRes.json();
    const status = verifyJson?.data?.status;

    if (status === "ACCEPTED") {
      const { data: paidOrder } = await serviceClient
        .from("shop_orders")
        .update({ status: "paid" })
        .eq("order_number", transactionId)
        .eq("status", "pending")
        .select()
        .maybeSingle();

      if (paidOrder) {
        const { data: orderItems } = await serviceClient
          .from("shop_order_items")
          .select("product_id, variant_id, quantity")
          .eq("order_id", paidOrder.id);

        for (const item of orderItems ?? []) {
          if (item.variant_id) {
            const { data: v } = await serviceClient
              .from("shop_product_variants")
              .select("stock")
              .eq("id", item.variant_id)
              .maybeSingle();
            if (v) {
              await serviceClient
                .from("shop_product_variants")
                .update({ stock: Math.max(0, v.stock - item.quantity) })
                .eq("id", item.variant_id);
            }
          } else if (item.product_id) {
            const { data: p } = await serviceClient
              .from("shop_products")
              .select("stock")
              .eq("id", item.product_id)
              .maybeSingle();
            if (p) {
              await serviceClient
                .from("shop_products")
                .update({ stock: Math.max(0, p.stock - item.quantity) })
                .eq("id", item.product_id);
            }
          }
        }

        const formattedTotal = formatPrice(
          paidOrder.total_cents,
          paidOrder.currency || "XOF"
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
              title: `Mobile Money validé • ${paidOrder.order_number}`,
              body: `${paidOrder.customer_name} a payé ${formattedTotal}.`,
              url: "/admin",
            },
            true
          ),
          paidOrder.user_id
            ? dispatchNotification(
                {
                  audience: "user",
                  userId: paidOrder.user_id,
                  kind: "order",
                  title: `Paiement confirmé — ${paidOrder.order_number}`,
                  body: `Merci ! Votre règlement de ${formattedTotal} est validé.`,
                  url: "/account",
                },
                true
              )
            : Promise.resolve(),
        ]);
      }
    } else if (status === "REFUSED") {
      await serviceClient
        .from("shop_orders")
        .update({ status: "cancelled" })
        .eq("order_number", transactionId)
        .eq("status", "pending");
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("CinetPay webhook error:", err);
    return NextResponse.json({ received: false }, { status: 500 });
  }
}
