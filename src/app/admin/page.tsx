import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import {
  createClient,
  createServiceRoleClient,
  getAuthContext,
} from "@/lib/supabase/server";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { SUPER_ADMIN_EMAIL, type AdminUserSummary } from "@/lib/admin";
import type {
  ShopAd,
  ShopCategory,
  ShopCoupon,
  ShopInquiry,
  ShopOrder,
  ShopProduct,
  ShopSettings,
} from "@/types/shop";

export const metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const { user, isAdmin } = await getAuthContext();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">
          Accès réservé à l&apos;administrateur
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Le compte <strong className="text-zinc-200">{user.email}</strong> est
          un compte client. Seul l&apos;administrateur de la boutique peut
          accéder à cet espace.
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la boutique
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const serviceClient = createServiceRoleClient();

  const [
    { data: productsData },
    { data: ordersData },
    { data: categoriesData },
    { data: couponsData },
    { data: adsData },
    { data: settingsData },
    { count: pushSubCount },
    { data: inquiriesData },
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
    supabase
      .from("shop_ads")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("shop_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle(),
    supabase
      .from("shop_push_subscriptions")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("shop_inquiries")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  let usersSummary: AdminUserSummary[] = [];
  if (serviceClient) {
    const [{ data: authUsersData }, { data: adminRows }] = await Promise.all([
      serviceClient.auth.admin.listUsers({ perPage: 100 }),
      serviceClient.from("shop_admins").select("user_id"),
    ]);

    const adminIds = new Set((adminRows ?? []).map((r) => r.user_id));
    usersSummary = (authUsersData?.users ?? []).map((u) => {
      const email = u.email || "";
      const isSuperAdmin = email.toLowerCase() === SUPER_ADMIN_EMAIL;
      return {
        id: u.id,
        email,
        fullName:
          (u.user_metadata?.full_name as string | undefined) ||
          email.split("@")[0] ||
          "Client",
        createdAt: u.created_at,
        isAdmin: adminIds.has(u.id),
        isSuperAdmin,
      };
    });
  }

  return (
    <AdminDashboardClient
      initialProducts={(productsData ?? []) as ShopProduct[]}
      initialOrders={(ordersData ?? []) as ShopOrder[]}
      initialCategories={(categoriesData ?? []) as ShopCategory[]}
      initialCoupons={(couponsData ?? []) as ShopCoupon[]}
      initialAds={(adsData ?? []) as ShopAd[]}
      initialSettings={(settingsData as ShopSettings | null) ?? null}
      pushSubscriberCount={pushSubCount ?? 0}
      initialInquiries={(inquiriesData ?? []) as ShopInquiry[]}
      initialUsers={usersSummary}
      isSuperAdmin={user.email?.toLowerCase() === SUPER_ADMIN_EMAIL}
    />
  );
}
