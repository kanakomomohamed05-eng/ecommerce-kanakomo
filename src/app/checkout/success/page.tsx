import Link from "next/link";
import { CheckCircle2, Package, ArrowRight, MessageCircle } from "lucide-react";
import { getStripe } from "@/lib/stripe";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { syncOrderToFactureApp } from "@/lib/invoice-sync";
import { formatPrice } from "@/lib/format";
import { ClearCartOnMount } from "@/components/checkout/ClearCartOnMount";

export const metadata = {
  title: "Commande confirmée — Kanakomo Beauté",
};

interface SuccessPageProps {
  searchParams: Promise<{
    session_id?: string;
    order?: string;
    provider?: string;
    amount?: string;
    currency?: string;
  }>;
}

export default async function CheckoutSuccessPage({
  searchParams,
}: SuccessPageProps) {
  const { session_id, order, provider, amount, currency } = await searchParams;
  let orderNumber: string | null = order ?? null;
  let amountTotal: number | null = amount ? Number(amount) : null;
  let currencyCode = (currency || "XOF").toUpperCase();
  let customerEmail: string | null = null;
  const isCod = provider === "cod";
  const isMobileMoney = provider === "mobile_money" || provider === "cinetpay";

  if (session_id) {
    const stripe = getStripe();
    if (stripe) {
      try {
        const session = await stripe.checkout.sessions.retrieve(session_id);
        orderNumber = session.metadata?.order_number ?? null;
        amountTotal = session.amount_total ?? null;
        currencyCode = (session.currency || "eur").toUpperCase();
        customerEmail =
          session.customer_details?.email ?? session.customer_email ?? null;

        // Fallback sync if webhook hasn't fired yet (e.g. local dev without stripe listen)
        const orderId = session.metadata?.order_id;
        if (orderId && session.payment_status === "paid") {
          const serviceClient = createServiceRoleClient();
          const dbClient = serviceClient ?? (await createClient());

          const { data: updatedOrder } = await dbClient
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

          // Only run side effects once when transitioning pending -> paid
          if (updatedOrder && serviceClient) {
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

            if (updatedOrder.coupon_code) {
              const { data: couponRow } = await serviceClient
                .from("shop_coupons")
                .select("id, used_count")
                .eq("code", updatedOrder.coupon_code)
                .maybeSingle();
              if (couponRow) {
                await serviceClient
                  .from("shop_coupons")
                  .update({ used_count: couponRow.used_count + 1 })
                  .eq("id", couponRow.id);
              }
            }

            await Promise.all([
              sendOrderConfirmationEmail({
                to: updatedOrder.customer_email,
                customerName: updatedOrder.customer_name,
                orderNumber: updatedOrder.order_number,
                totalCents: updatedOrder.total_cents,
                currency: updatedOrder.currency,
              }),
              syncOrderToFactureApp(updatedOrder.id),
            ]);
          }
        }
      } catch {
        // Ignore lookup error
      }
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <ClearCartOnMount />

      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
        <CheckCircle2 className="h-10 w-10" />
      </div>

      <h1 className="mt-6 text-3xl font-extrabold text-white">
        Merci pour votre commande !
      </h1>
      <p className="mt-3 text-sm text-zinc-400">
        {isCod
          ? "Votre commande en Paiement à la livraison (Cash) est enregistrée ! Mohamed Kanakomo va confirmer votre livraison très rapidement."
          : isMobileMoney
            ? "Votre règlement Mobile Money a bien été enregistré ! Mohamed Kanakomo vérifie la transaction et prépare votre expédition express."
            : "Votre paiement a été validé avec succès. Notre équipe prépare votre colis pour une expédition express."}
      </p>

      {(orderNumber || amountTotal) && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-zinc-900/60 p-6 text-left space-y-3 text-sm">
          {orderNumber && (
            <div className="flex justify-between">
              <span className="text-zinc-400">Numéro de commande</span>
              <span className="font-mono font-semibold text-white">
                {orderNumber}
              </span>
            </div>
          )}
          {customerEmail && (
            <div className="flex justify-between">
              <span className="text-zinc-400">Email de confirmation</span>
              <span className="text-zinc-200">{customerEmail}</span>
            </div>
          )}
          {amountTotal !== null && (
            <div className="flex justify-between border-t border-white/10 pt-3 font-bold">
              <span className="text-zinc-300">
                {isCod ? "Montant à régler à la livraison" : "Montant payé"}
              </span>
              <span className="text-emerald-400">
                {formatPrice(amountTotal, currencyCode)}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/account"
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-400"
        >
          <Package className="h-4 w-4" />
          Suivre ma commande
        </Link>
        <Link
          href="/chat"
          className="inline-flex items-center gap-2 rounded-xl bg-[#00a884] px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <MessageCircle className="h-4 w-4" />
          Discuter sur WhatsApp
        </Link>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-6 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          Continuer mes achats
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
