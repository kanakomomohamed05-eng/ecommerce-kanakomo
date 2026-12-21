import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { formatDate, formatPrice, ORDER_STATUS_META } from "@/lib/format";
import { PrintInvoiceButton } from "@/components/account/PrintInvoiceButton";
import type { ShopOrder } from "@/types/shop";

export const metadata = {
  title: "Facture — Kanakomo Beauté",
};

export default async function OrderInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await getAuthContext();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: orderData } = await supabase
    .from("shop_orders")
    .select("*, items:shop_order_items(*)")
    .eq("id", id)
    .maybeSingle();

  if (!orderData) {
    notFound();
  }

  const order = orderData as ShopOrder;
  const statusMeta = ORDER_STATUS_META[order.status];
  const htCents = Math.round(order.total_cents / 1.2);
  const tvaCents = order.total_cents - htCents;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à mes commandes
        </Link>
        <PrintInvoiceButton />
      </div>

      {/* Printable Invoice Sheet */}
      <div className="rounded-2xl border border-white/10 bg-white p-5 text-zinc-900 shadow-2xl sm:p-12 print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-zinc-200 pb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white">
                <Sparkles className="h-5 w-5" />
              </span>
              <span className="text-2xl font-extrabold tracking-tight text-zinc-900">
                Kanakomo<span className="text-amber-600">Beauté</span>
              </span>
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              Kanakomo Beauté & Divers
              <br />
              Cosmétiques, Pommades Naturelles & Produits Divers
              <br />
              Contact : kanakomomohamed05@gmail.com
              <br />
              Tél / WhatsApp : +223 64 27 29 18 / +223 70 55 37 66
            </p>
          </div>

          <div className="text-left sm:text-right">
            <h1 className="text-2xl font-bold uppercase tracking-wider text-zinc-900">
              Facture
            </h1>
            <p className="mt-1 font-mono text-sm font-semibold text-zinc-700">
              {order.order_number}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Date : {formatDate(order.created_at)}
            </p>
            <p
              className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-extrabold ${
                order.status === "pending" || order.status === "cancelled"
                  ? "bg-amber-100 text-amber-900 border border-amber-400"
                  : "bg-emerald-100 text-emerald-900 border border-emerald-400"
              }`}
            >
              {order.status === "pending"
                ? "⏳ NON PAYÉE — EN ATTENTE DE VÉRIFICATION"
                : order.status === "cancelled"
                  ? "❌ COMMANDE ANNULÉE"
                  : `✅ ${statusMeta.label.toUpperCase()}`}
            </p>
          </div>
        </div>

        {/* Client & Shipping */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Facturé à
            </p>
            <p className="mt-1 font-semibold text-zinc-900">
              {order.customer_name}
            </p>
            <p className="text-zinc-600">{order.customer_email}</p>
            {order.customer_phone && (
              <p className="text-zinc-600">{order.customer_phone}</p>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Adresse de livraison
            </p>
            <p className="mt-1 text-zinc-700">
              {order.shipping_address?.line1}
              {order.shipping_address?.line2 && (
                <>
                  <br />
                  {order.shipping_address.line2}
                </>
              )}
              <br />
              {order.shipping_address?.postal_code}{" "}
              {order.shipping_address?.city}
              <br />
              {order.shipping_address?.country}
            </p>
          </div>
        </div>

        {/* Items Table */}
        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-zinc-200 text-xs uppercase text-zinc-500">
                <th className="py-3">Article</th>
                <th className="py-3 text-right">Prix unitaire</th>
                <th className="py-3 text-right">Qté</th>
                <th className="py-3 text-right">Total TTC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {(order.items ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5">
                    <p className="font-medium text-zinc-900">
                      {item.product_name}
                    </p>
                    {item.variant_label && (
                      <p className="text-xs text-zinc-500">
                        Variante : {item.variant_label}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 text-right text-zinc-700">
                    {formatPrice(item.unit_price_cents, order.currency)}
                  </td>
                  <td className="py-3.5 text-right text-zinc-700">
                    {item.quantity}
                  </td>
                  <td className="py-3.5 text-right font-semibold text-zinc-900">
                    {formatPrice(
                      item.unit_price_cents * item.quantity,
                      order.currency
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="mt-8 flex justify-end">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Sous-total TTC</span>
              <span>{formatPrice(order.subtotal_cents, order.currency)}</span>
            </div>
            {order.discount_cents > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Remise ({order.coupon_code})</span>
                <span>-{formatPrice(order.discount_cents, order.currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Livraison</span>
              <span>
                {order.shipping_cents === 0
                  ? "Offerte"
                  : formatPrice(order.shipping_cents, order.currency)}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-200 pt-2 text-xs text-zinc-500">
              <span>Dont Total HT</span>
              <span>{formatPrice(htCents, order.currency)}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-500">
              <span>Dont TVA (20%)</span>
              <span>{formatPrice(tvaCents, order.currency)}</span>
            </div>
            <div className="flex justify-between border-t-2 border-zinc-900 pt-3 text-base font-extrabold text-zinc-900">
              <span>Total TTC</span>
              <span>{formatPrice(order.total_cents, order.currency)}</span>
            </div>
          </div>
        </div>

        <p className="mt-12 border-t border-zinc-200 pt-4 text-center text-xs text-zinc-400">
          Merci de votre confiance. Tous nos produits bénéficient de la garantie
          légale de conformité de 2 ans.
        </p>
      </div>
    </div>
  );
}
