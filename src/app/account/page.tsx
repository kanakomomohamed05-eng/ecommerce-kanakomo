import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Package,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  FileText,
  Truck,
  MessageCircle,
  Heart,
  Mail,
} from "lucide-react";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { formatDate, formatPrice, ORDER_STATUS_META } from "@/lib/format";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { ProfileEditor } from "@/components/account/ProfileEditor";
import { PasswordEditor } from "@/components/account/PasswordEditor";
import type { ShopOrder, ShopProfile } from "@/types/shop";

export const metadata = {
  title: "Mon Compte",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const { user, isAdmin } = await getAuthContext();
  if (!user) {
    redirect("/login?next=/account");
  }

  const supabase = await createClient();
  const [{ data: ordersData }, { data: profileData }] = await Promise.all([
    supabase
      .from("shop_orders")
      .select("*, items:shop_order_items(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("shop_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const orders = (ordersData ?? []) as ShopOrder[];
  const profile = profileData as ShopProfile | null;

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

      {/* Quick User Interactions with Mohamed Kanakomo */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link
          href="/chat"
          className="flex items-center gap-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 transition hover:bg-emerald-500/20"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00a884] text-white">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">WhatsApp Direct</p>
            <p className="text-xs text-emerald-200/80">
              Texte, Vocal & Statuts avec Mohamed
            </p>
          </div>
        </Link>

        <Link
          href="/contact"
          className="flex items-center gap-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 transition hover:bg-amber-500/20"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">Écrire à l&apos;Admin</p>
            <p className="text-xs text-amber-200/80">
              Demande spéciale ou commande en gros
            </p>
          </div>
        </Link>

        <Link
          href="/wishlist"
          className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-zinc-900/70 p-4 transition hover:border-rose-500/40"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <Heart className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-white">Mes Favoris</p>
            <p className="text-xs text-zinc-400">
              Retrouvez vos soins sauvegardés
            </p>
          </div>
        </Link>
      </div>

      {/* Editable User Profile & Password */}
      <div className="mt-6 space-y-4">
        <ProfileEditor
          userId={user.id}
          email={user.email || ""}
          initialFullName={
            profile?.full_name || user.user_metadata?.full_name || ""
          }
          initialPhone={profile?.phone || user.user_metadata?.phone || ""}
          initialCity={profile?.city || user.user_metadata?.city || ""}
          initialCountry={
            profile?.country || user.user_metadata?.country || "Mali"
          }
        />
        <PasswordEditor />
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
                        Total & Paiement
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-white">
                          {formatPrice(order.total_cents, order.currency)}
                        </p>
                        {order.payment_channel && (
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              order.payment_channel === "WAVE"
                                ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                                : order.payment_channel === "ORANGE_MONEY"
                                  ? "border-orange-500/40 bg-orange-500/15 text-orange-300"
                                  : order.payment_channel === "MOBICASH"
                                    ? "border-teal-500/40 bg-teal-500/15 text-teal-300"
                                    : order.payment_channel === "CASH_ON_DELIVERY"
                                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                      : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {order.payment_channel === "CASH_ON_DELIVERY"
                              ? "Livraison Cash"
                              : order.payment_channel.replace("_", " ")}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === "pending" &&
                        (order.payment_channel === "WAVE" ||
                          order.payment_channel === "ORANGE_MONEY" ||
                          order.payment_channel === "MOBICASH") && (
                          <Link
                            href={`/checkout/pay/${encodeURIComponent(order.order_number)}?channel=${encodeURIComponent(order.payment_channel)}&amount=${order.total_cents}&currency=${order.currency}`}
                            className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-sky-400"
                          >
                            Payer via {order.payment_channel.replace("_", " ")}
                          </Link>
                        )}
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
