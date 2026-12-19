import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import type {
  ShopCategory,
  ShopCoupon,
  ShopOrder,
  ShopProduct,
} from "@/types/shop";

export const metadata = {
  title: "Administration — VoltTech",
};

export default async function AdminPage() {
  const { user, isAdmin } = await getAuthContext();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">
          Accès Administrateur requis
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Votre compte (<strong className="text-zinc-200">{user.email}</strong>)
          n&apos;a pas encore les droits administrateur sur la boutique.
        </p>

        <div className="mt-6 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
            Activer votre compte en tant qu&apos;Admin (Supabase SQL Editor)
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-zinc-950 p-4 text-xs text-emerald-300">
{`INSERT INTO public.shop_admins (user_id)
VALUES ('${user.id}')
ON CONFLICT DO NOTHING;`}
          </pre>
        </div>

        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la boutique
        </Link>
      </div>
    );
  }

  const supabase = await createClient();

  const [
    { data: productsData },
    { data: ordersData },
    { data: categoriesData },
    { data: couponsData },
  ] = await Promise.all([
    supabase
      .from("shop_products")
      .select("*, variants:shop_product_variants(*)")
      .order("created_at", { ascending: false }),
    supabase
      .from("shop_orders")
      .select("*, items:shop_order_items(*)")
      .order("created_at", { ascending: false }),
    supabase
      .from("shop_categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("shop_coupons")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <AdminDashboardClient
      initialProducts={(productsData ?? []) as ShopProduct[]}
      initialOrders={(ordersData ?? []) as ShopOrder[]}
      initialCategories={(categoriesData ?? []) as ShopCategory[]}
      initialCoupons={(couponsData ?? []) as ShopCoupon[]}
    />
  );
}
