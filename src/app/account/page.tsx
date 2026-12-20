import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Package,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  FileText,
  Truck,
} from "lucide-react";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { formatDate, formatPrice, ORDER_STATUS_META } from "@/lib/format";
import { SignOutButton } from "@/components/auth/SignOutButton";
import type { ShopOrder } from "@/types/shop";

export const metadata = {
  title: "Mon Compte — Kanakomo Beauté",
};

export default async function AccountPage() {
  const { user, isAdmin } = await getAuthContext();
  if (!user) {
    redirect("/login?next=/account");
  }

  const supabase = await createClient();
  const { data: ordersData } = await supabase
    .from("shop_orders")
    .select("*, items:shop_order_items(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const orders = (ordersData ?? []) as ShopOrder[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400 border border-orange-500/30">
            <UserIcon className="h-7 w-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white">
                {user.user_metadata?.full_name || "Mon Compte"}
              </h1>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 text-xs font-semibold text-orange-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-400">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-400"
            >
              <ShieldCheck className="h-4 w-4" />
              Espace Admin
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>

      <section className="mt-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Package className="h-5 w-5 text-orange-400" />
            Historique de vos commandes ({orders.length})
          </h2>
          <Link
            href="/products"
            className="text-sm font-medium text-orange-400 hover:text-orange-300"
          >
            Continuer mes achats →
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-zinc-600" />
            <h3 className="mt-4 text-base font-semibold text-white">
              Aucune commande pour le moment
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              Découvrez nos pommades naturelles, soins cosmétiques et produits divers pour passer votre première commande.
            </p>
            <Link
              href="/products"
              className="mt-6 inline-flex items-center rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-400"
            >
              Explorer le catalogue
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status];
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6 overflow-x-clip"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-zinc-500">
                        Commande
                      </p>
                      <p className="font-mono text-sm font-semibold text-white">
                        {order.order_number}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-zinc-500">
                        Date
                      </p>
                      <p className="text-sm text-zinc-300">
                        {formatDate(order.created_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-zinc-500">
                        Total
                      </p>
                      <p className="text-sm font-bold text-white">
                        {formatPrice(order.total_cents, order.currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                      <Link
                        href={`/account/orders/${order.id}/invoice`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-orange-500/40 hover:text-orange-300"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Facture PDF
                      </Link>
                    </div>
                  </div>

                  {order.tracking_number && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-4 py-2.5 text-xs text-indigo-200">
                      <Truck className="h-4 w-4 text-indigo-400" />
                      <span>
                        Suivi colis ({order.tracking_carrier || "Transporteur"}) :
                      </span>
                      <span className="font-mono font-semibold text-white">
                        {order.tracking_number}
                      </span>
                    </div>
                  )}

                  {order.items && order.items.length > 0 && (
                    <ul className="mt-4 divide-y divide-white/5">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between py-3 text-sm"
                        >
                          <div className="flex items-center gap-3">
                            {item.product_image && (
                              <img
                                src={item.product_image}
                                alt={item.product_name}
                                className="h-11 w-11 rounded-lg object-cover border border-white/10"
                              />
                            )}
                            <div>
                              <p className="font-medium text-white">
                                {item.product_name}
                              </p>
                              {item.variant_label && (
                                <p className="text-xs text-orange-400">
                                  {item.variant_label}
                                </p>
                              )}
                              <p className="text-xs text-zinc-400">
                                Quantité : {item.quantity} ×{" "}
                                {formatPrice(item.unit_price_cents, order.currency)}
                              </p>
                            </div>
                          </div>
                          <p className="font-medium text-zinc-200">
                            {formatPrice(
                              item.unit_price_cents * item.quantity,
                              order.currency
                            )}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
