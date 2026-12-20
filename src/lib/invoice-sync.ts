import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { convertEurCentsToUnitAmount } from "@/lib/format";
import type { ShopOrder, ShopOrderItem } from "@/types/shop";

export const FACTURE_APP_URL = "https://facture-kanakomo-boutique.com";
export const BADENYA_ORG_ID = "e859e322-8419-4375-b9a8-c0076ea36c8e";

function toWholeXof(amount: number, currency: string): number {
  const upper = (currency || "XOF").toUpperCase();
  if (upper === "XOF") return Math.round(amount);
  if (upper === "USD") {
    const eurCents = Math.round(amount / 1.08);
    return convertEurCentsToUnitAmount(eurCents, "XOF");
  }
  return convertEurCentsToUnitAmount(amount, "XOF");
}

function mapPaymentMethod(provider?: string | null, channel?: string | null): string {
  if (channel === "ORANGE_MONEY") return "orange_money";
  if (channel === "WAVE") return "other";
  if (channel === "MOBICASH") return "other";
  if (provider === "stripe") return "card";
  return "other";
}

/**
 * Automatically creates a paid invoice inside facture-kanakomo-boutique.com
 * (public.clients, public.invoices, public.invoice_items, public.payments)
 * under Mohamed Kanakomo's Badenya organization.
 * Idempotent: skips if order.external_invoice_id is already set.
 */
export async function syncOrderToFactureApp(orderId: string): Promise<{
  invoiceId: string | null;
  alreadySynced?: boolean;
  error?: string;
}> {
  const db = createServiceRoleClient() ?? (await createClient());

  const { data: orderRow, error: orderErr } = await db
    .from("shop_orders")
    .select("*, items:shop_order_items(*)")
    .eq("id", orderId)
    .maybeSingle();

  if (orderErr || !orderRow) {
    return { invoiceId: null, error: "Commande introuvable." };
  }

  const order = orderRow as ShopOrder & {
    external_invoice_id?: string | null;
    payment_provider?: string | null;
    payment_channel?: string | null;
  };

  if (order.external_invoice_id) {
    return { invoiceId: order.external_invoice_id, alreadySynced: true };
  }

  // 1. Find or create client under Badenya organization
  const { data: existingClient } = await db
    .from("clients")
    .select("id")
    .eq("organization_id", BADENYA_ORG_ID)
    .eq("email", order.customer_email)
    .maybeSingle();

  let clientId = existingClient?.id ?? null;

  if (!clientId) {
    const { data: createdClient } = await db
      .from("clients")
      .insert({
        organization_id: BADENYA_ORG_ID,
        name: order.customer_name,
        contact_name: order.customer_name,
        email: order.customer_email,
        phone: order.customer_phone || "",
        address: order.shipping_address?.line1 || "",
        city: order.shipping_address?.city || "",
        country: order.shipping_address?.country || "Mali",
      })
      .select("id")
      .single();

    clientId = createdClient?.id ?? null;
  }

  // 2. Compute XOF whole amounts for Badenya invoice
  const items = (order.items ?? []) as ShopOrderItem[];
  const subtotalXof = toWholeXof(order.subtotal_cents, order.currency);
  const discountXof = toWholeXof(order.discount_cents || 0, order.currency);
  const shippingXof = toWholeXof(order.shipping_cents || 0, order.currency);
  const totalXof = toWholeXof(order.total_cents, order.currency);
  const today = new Date().toISOString().slice(0, 10);

  const { data: invoice, error: invErr } = await db
    .from("invoices")
    .insert({
      organization_id: BADENYA_ORG_ID,
      client_id: clientId,
      number: `FAC-${order.order_number}`,
      status: "paid",
      document_type: "invoice",
      issue_date: today,
      due_date: today,
      currency: "XOF",
      subtotal: subtotalXof + shippingXof,
      discount_type: discountXof > 0 ? "fixed" : null,
      discount_value: discountXof,
      discount_amount: discountXof,
      tax_amount: 0,
      total: totalXof,
      amount_paid: totalXof,
      notes: `Commande boutique en ligne Kanakomo Beauté (${order.order_number})${order.coupon_code ? ` • Code promo: ${order.coupon_code}` : ""}`,
      client_snapshot: {
        name: order.customer_name,
        email: order.customer_email,
        phone: order.customer_phone || "",
        address: order.shipping_address?.line1 || "",
        city: order.shipping_address?.city || "",
        country: order.shipping_address?.country || "Mali",
      },
      sent_at: new Date().toISOString(),
      paid_at: new Date().toISOString(),
      created_by: "a6fd1bc9-901a-44d0-a0f1-defc77f4f6dd",
    })
    .select("id")
    .single();

  if (invErr || !invoice) {
    console.error("Facture sync error:", invErr);
    return {
      invoiceId: null,
      error: invErr?.message || "Impossible de créer la facture.",
    };
  }

  // 3. Insert invoice items (+ shipping line if applicable)
  const itemRows = items.map((item, idx) => {
    const unitXof = toWholeXof(item.unit_price_cents, order.currency);
    return {
      invoice_id: invoice.id,
      position: idx,
      description: item.variant_label
        ? `${item.product_name} (${item.variant_label})`
        : item.product_name,
      quantity: item.quantity,
      unit_price: unitXof,
      tax_rate: 0,
      line_total: unitXof * item.quantity,
    };
  });

  if (shippingXof > 0) {
    itemRows.push({
      invoice_id: invoice.id,
      position: itemRows.length,
      description: "Livraison Rapide",
      quantity: 1,
      unit_price: shippingXof,
      tax_rate: 0,
      line_total: shippingXof,
    });
  }

  if (itemRows.length > 0) {
    await db.from("invoice_items").insert(itemRows);
  }

  // 4. Record payment
  await db.from("payments").insert({
    invoice_id: invoice.id,
    amount: totalXof,
    paid_on: today,
    method: mapPaymentMethod(order.payment_provider, order.payment_channel),
    reference: order.order_number,
  });

  // 5. Link order -> external invoice
  await db
    .from("shop_orders")
    .update({ external_invoice_id: invoice.id })
    .eq("id", order.id);

  return { invoiceId: invoice.id };
}
