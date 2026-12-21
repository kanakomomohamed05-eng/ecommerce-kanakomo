import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Package,
  ArrowRight,
  MessageCircle,
  Smartphone,
} from "lucide-react";
import { getStripe } from "@/lib/stripe";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { syncOrderToFactureApp } from "@/lib/invoice-sync";
import { formatPrice } from "@/lib/format";
import { ClearCartOnMount } from "@/components/checkout/ClearCartOnMount";

export const metadata = {
  title: "Suivi de commande — Kanakomo Beauté",
};

interface SuccessPageProps {
  searchParams: Promise<{
    session_id?: string;
    order?: string;
    provider?: string;
    channel?: string;
    amount?: string;
    currency?: string;
    ref?: string;
  }>;
}

export default async function CheckoutSuccessPage({
  searchParams,
}: SuccessPageProps) {
  const {
    session_id,
    order,
    provider,
    channel,
    amount,
    currency,
    ref,
  } = await searchParams;

  let orderNumber: string | null = order ?? null;
  let amountTotal: number | null = amount ? Number(amount) : null;
  let currencyCode = (currency || "XOF").toUpperCase();
  let customerEmail: string | null = null;

  // STRICT PAYMENT TRUTH: verifiedPaid ONLY becomes true when an official gateway
  // (Stripe API or CinetPay API) cryptographically confirms the funds were debited!
  let verifiedPaid = false;
  let gatewayRejected = false;

  const isCod = provider === "cod";
  const isManualTransferPending =
    provider === "transfer_pending" || provider === "mobile_money";

  // 1. Authoritative Stripe API verification
  if (session_id) {
    const stripe = getStripe();
    if (stripe) {
      try {
        const session = await stripe.checkout.sessions.retrieve(session_id);
        orderNumber = session.metadata?.order_number ?? orderNumber;
        amountTotal = session.amount_total ?? amountTotal;
        currencyCode = (session.currency || "eur").toUpperCase();
        customerEmail =
          session.customer_details?.email ?? session.customer_email ?? null;

        if (session.payment_status === "paid") {
          verifiedPaid = true;
          const orderId = session.metadata?.order_id;
          if (orderId) {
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

            if (updatedOrder && serviceClient) {
              const { data: orderItems } = await serviceClient
                .from("shop_order_items")
                .select("product_id, variant_id, quantity")
                .eq("order_id", orderId);

              for (const item of orderItems ?? []) {
                if (item.variant_id) {
                  const { data: variant } = await serviceClient
                    .from("shop_product_variants")
                    .select("stock")
                    .eq("id", item.variant_id)
                    .maybeSingle();
                  if (variant) {
                    await serviceClient
                      .from("shop_product_variants")
                      .update({
                        stock: Math.max(0, variant.stock - item.quantity),
                      })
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
                      .update({
                        stock: Math.max(0, prod.stock - item.quantity),
                      })
                      .eq("id", item.product_id);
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
        } else {
          gatewayRejected = true;
        }
      } catch {
        gatewayRejected = true;
      }
    }
  }

  // 2. Authoritative CinetPay API verification (when CinetPay gateway redirects back)
  if (provider === "cinetpay" && orderNumber) {
    const apiKey = process.env.CINETPAY_API_KEY?.trim();
    const siteId = process.env.CINETPAY_SITE_ID?.trim();
    if (apiKey && siteId) {
      try {
        const verifyRes = await fetch(
          "https://api-checkout.cinetpay.com/v2/payment/check",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              apikey: apiKey,
              site_id: siteId,
              transaction_id: orderNumber,
            }),
            cache: "no-store",
          }
        );
        const verifyJson = await verifyRes.json();
        if (verifyJson?.data?.status === "ACCEPTED") {
          verifiedPaid = true;
        } else {
          gatewayRejected = true;
        }
      } catch {
        gatewayRejected = true;
      }
    } else {
      gatewayRejected = true;
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20 text-center">
      {(verifiedPaid || isCod || isManualTransferPending) && (
        <ClearCartOnMount />
      )}

      {/* Status Icon */}
      {verifiedPaid ? (
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-10 w-10" />
        </div>
      ) : gatewayRejected ? (
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-rose-500/35 bg-rose-500/15 text-rose-400">
          <AlertTriangle className="h-10 w-10" />
        </div>
      ) : isCod ? (
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
          <Package className="h-10 w-10" />
        </div>
      ) : (
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
          <Clock className="h-10 w-10" />
        </div>
      )}

      {/* Explicit Payment Status Pill */}
      <div className="mt-4">
        {verifiedPaid ? (
          <span className="inline-flex rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-300">
            ✅ PAIEMENT DÉBITÉ & CONFIRMÉ
          </span>
        ) : gatewayRejected ? (
          <span className="inline-flex rounded-full border border-rose-500/40 bg-rose-500/15 px-3.5 py-1 text-xs font-extrabold text-rose-300">
            ❌ PAIEMENT NON EFFECTUÉ (AUCUN DÉBIT)
          </span>
        ) : isCod ? (
          <span className="inline-flex rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-300">
            🚚 PAIEMENT EN ESPÈCES À LA LIVRAISON
          </span>
        ) : (
          <span className="inline-flex rounded-full border border-amber-500/40 bg-amber-500/15 px-3.5 py-1 text-xs font-extrabold text-amber-300">
            ⏳ EN ATTENTE DE VÉRIFICATION — NON ENCORE PAYÉE
          </span>
        )}
      </div>

      {/* Heading */}
      <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-white">
        {verifiedPaid
          ? "Paiement validé avec succès !"
          : gatewayRejected
            ? "Le paiement n'a pas abouti"
            : isCod
              ? "Commande à la livraison enregistrée !"
              : "Vérification du transfert en cours"}
      </h1>

      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zinc-300">
        {verifiedPaid
          ? "Votre paiement a bien été débité et confirmé. Mohamed Kanakomo prépare votre colis pour une expédition rapide."
          : gatewayRejected
            ? "Aucun argent n'a été débité de votre compte. Vous pouvez reprendre le paiement de votre commande ci-dessous."
            : isCod
              ? "Vous réglerez le montant exact en espèces directement au livreur à la réception de votre colis."
              : "Votre commande est réservée mais N'EST PAS ENCORE MARQUÉE PAYÉE. Mohamed Kanakomo vérifie la réception effective de l'argent sur son compte (+223 70 55 37 66) avant de valider le paiement."}
      </p>

      {/* Order Summary Box — NEVER says "Montant payé" unless verifiedPaid is true! */}
      {(orderNumber || amountTotal !== null) && (
        <div className="mt-7 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 sm:p-6 text-left space-y-3 text-sm">
          {orderNumber && (
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Numéro de commande</span>
              <span className="font-mono font-semibold text-white">
                {orderNumber}
              </span>
            </div>
          )}

          <div className="flex justify-between gap-2">
            <span className="text-zinc-400">État du règlement</span>
            <span
              className={`font-bold ${
                verifiedPaid
                  ? "text-emerald-400"
                  : gatewayRejected
                    ? "text-rose-400"
                    : "text-amber-300"
              }`}
            >
              {verifiedPaid
                ? "Payé & Vérifié"
                : gatewayRejected
                  ? "Non payé"
                  : isCod
                    ? "À payer à la livraison"
                    : "En attente de réception Admin"}
            </span>
          </div>

          {ref && (
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Référence déclarée</span>
              <span className="font-mono text-xs text-zinc-200">{ref}</span>
            </div>
          )}

          {customerEmail && (
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Email</span>
              <span className="text-zinc-200 break-all">{customerEmail}</span>
            </div>
          )}

          {amountTotal !== null && (
            <div className="flex justify-between gap-2 border-t border-white/10 pt-3 font-bold">
              <span className="text-zinc-200">
                {verifiedPaid
                  ? "Montant payé"
                  : isCod
                    ? "Montant à payer à la livraison"
                    : "Montant à recevoir (non encore validé)"}
              </span>
              <span
                className={
                  verifiedPaid ? "text-emerald-400" : "text-amber-400"
                }
              >
                {formatPrice(amountTotal, currencyCode)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Warning & Action if user didn't actually send the Wave transfer yet */}
      {!verifiedPaid && !isCod && orderNumber && amountTotal !== null && (
        <div className="mt-5 rounded-2xl border border-sky-500/35 bg-sky-950/25 p-4 text-left text-xs text-sky-100 space-y-3">
          <p className="leading-relaxed">
            <strong>L&apos;argent n&apos;est pas encore sorti de votre compte Wave / Mobile Money ?</strong>{" "}
            Cliquez sur le bouton ci-dessous pour ouvrir Wave et envoyer{" "}
            <strong>{formatPrice(amountTotal, currencyCode)}</strong> au{" "}
            <strong>+223 70 55 37 66</strong> :
          </p>
          <Link
            href={`/checkout/pay/${encodeURIComponent(orderNumber)}?channel=${encodeURIComponent(channel || "WAVE")}&amount=${amountTotal}&currency=${currencyCode}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1dc4ff] px-4 py-3 text-xs font-extrabold text-zinc-950 hover:brightness-110"
          >
            <Smartphone className="h-4 w-4" />
            Effectuer / Refaire le paiement Wave ({formatPrice(amountTotal, currencyCode)})
          </Link>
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
