"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  ShoppingCart,
  Layers,
  Euro,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Check,
  Tag,
  Truck,
  Users,
  ShieldCheck,
  Megaphone,
  Settings,
  Bell,
  ExternalLink,
  FileText,
  Download,
  MessageCircle,
  Inbox,
  BarChart3,
  Eye,
  TrendingUp,
  Banknote,
} from "lucide-react";
import Link from "next/link";
import type { AdminUserSummary } from "@/lib/admin";
import { createClient } from "@/lib/supabase/client";
import {
  formatDate,
  formatPrice,
  ORDER_STATUS_META,
  slugify,
} from "@/lib/format";
import type {
  OrderStatus,
  ShopAd,
  ShopCategory,
  ShopCoupon,
  ShopInquiry,
  ShopOrder,
  ShopProduct,
  ShopProductVariant,
  ShopSettings,
  SupportedCurrency,
} from "@/types/shop";
import { ProductImageUpload } from "@/components/admin/ProductImageUpload";

interface AdminDashboardClientProps {
  initialProducts: ShopProduct[];
  initialOrders: ShopOrder[];
  initialCategories: ShopCategory[];
  initialCoupons: ShopCoupon[];
  initialAds: ShopAd[];
  initialSettings: ShopSettings | null;
  pushSubscriberCount: number;
  initialInquiries: ShopInquiry[];
  initialUsers: AdminUserSummary[];
  isSuperAdmin: boolean;
}

type Tab =
  | "stats"
  | "products"
  | "orders"
  | "inquiries"
  | "coupons"
  | "ads"
  | "categories"
  | "users"
  | "settings";

const EMPTY_FORM = {
  id: "",
  name: "",
  brand: "Kanakomo Naturel",
  category_id: "",
  sku: "",
  price_eur: "",
  compare_at_eur: "",
  stock: "20",
  image_url:
    "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=1000&q=80",
  short_description: "",
  description: "",
  featured: false,
  is_active: true,
};

export function AdminDashboardClient({
  initialProducts,
  initialOrders,
  initialCategories,
  initialCoupons,
  initialAds,
  initialSettings,
  pushSubscriberCount,
  initialInquiries,
  initialUsers,
  isSuperAdmin,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("products");
  const [products, setProducts] = useState<ShopProduct[]>(initialProducts);
  const [orders, setOrders] = useState<ShopOrder[]>(initialOrders);
  const [categories, setCategories] =
    useState<ShopCategory[]>(initialCategories);
  const [coupons, setCoupons] = useState<ShopCoupon[]>(initialCoupons);
  const [ads, setAds] = useState<ShopAd[]>(initialAds);
  const [inquiries, setInquiries] = useState<ShopInquiry[]>(initialInquiries);
  const [users, setUsers] = useState<AdminUserSummary[]>(initialUsers);

  const handleInquiryStatus = async (
    id: string,
    status: "new" | "replied" | "resolved"
  ) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("shop_inquiries")
      .update({ status })
      .eq("id", id);
    if (!error) {
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === id ? { ...inq, status } : inq))
      );
    }
  };

  // Push Notification Broadcast state
  const [pushTitle, setPushTitle] = useState("Kanakomo Beauté ✨ Promo Flash !");
  const [pushBody, setPushBody] = useState(
    "Découvrez nos pommades karité & parfums Musc Tahara ! -10% avec BIENVENUE10."
  );
  const [pushUrl, setPushUrl] = useState("/products");
  const [pushSending, setPushSending] = useState(false);
  const [pushResult, setPushResult] = useState<string | null>(null);

  // Complete App Settings state (auto-normalize legacy phone number if present)
  const [settings, setSettings] = useState<ShopSettings>(() => {
    const base: ShopSettings = initialSettings ?? {
      id: "default",
      store_name: "Kanakomo Beauté",
      store_tagline: "Cosmétiques Naturels, Pommades & Produits Divers",
      owner_name: "Mohamed Kanakomo",
      contact_email: "kanakomomohamed05@gmail.com",
      whatsapp_number: "+223 64 27 29 18 / +223 70 55 37 66",
      default_currency: "XOF",
      free_shipping_threshold_cents: 5000,
      standard_shipping_cents: 490,
      stripe_enabled: true,
      orange_money_enabled: true,
      wave_enabled: true,
      mobicash_enabled: true,
      cod_enabled: true,
      maintenance_mode: false,
      updated_at: new Date().toISOString(),
    };
    if (base.whatsapp_number?.replace(/\s+/g, "").includes("72077247")) {
      return {
        ...base,
        whatsapp_number: "+223 64 27 29 18 / +223 70 55 37 66",
      };
    }
    return base;
  });
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  // Ads creation form
  const [adTitle, setAdTitle] = useState("");
  const [adSubtitle, setAdSubtitle] = useState("");
  const [adBadge, setAdBadge] = useState("PUBLICITÉ");
  const [adCtaLabel, setAdCtaLabel] = useState("Découvrir");
  const [adCtaHref, setAdCtaHref] = useState("/products");
  const [adPlacement, setAdPlacement] = useState<"top_bar" | "home_banner" | "catalog_banner">("home_banner");
  const [adMediaType, setAdMediaType] = useState<"image" | "video">("image");
  const [adImageUrl, setAdImageUrl] = useState("");
  const [adVideoUrl, setAdVideoUrl] = useState("");
  const [adUploadingVideo, setAdUploadingVideo] = useState(false);
  const [adSaving, setAdSaving] = useState(false);

  // User/Admin creation form
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"client" | "admin">("client");
  const [userSaving, setUserSaving] = useState(false);
  const [userMsg, setUserMsg] = useState<string | null>(null);
  const [userErr, setUserErr] = useState<string | null>(null);

  // Coupon form state
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponValue, setCouponValue] = useState("10");
  const [couponMinEur, setCouponMinEur] = useState("0");
  const [couponSaving, setCouponSaving] = useState(false);

  // Order tracking draft state
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { carrier: string; number: string }>
  >(() =>
    Object.fromEntries(
      initialOrders.map((o) => [
        o.id,
        {
          carrier: o.tracking_carrier || "Colissimo",
          number: o.tracking_number || "",
        },
      ])
    )
  );
  const [trackingSavingId, setTrackingSavingId] = useState<string | null>(null);
  const [syncingInvoiceId, setSyncingInvoiceId] = useState<string | null>(null);

  const handleSyncOrderInvoice = async (orderId: string) => {
    setSyncingInvoiceId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/sync-invoice`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.invoiceId) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, external_invoice_id: data.invoiceId } : o
          )
        );
      }
    } finally {
      setSyncingInvoiceId(null);
    }
  };

  // Product modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Variant editor inside product modal
  const [variants, setVariants] = useState<ShopProductVariant[]>([]);
  const [newVarColor, setNewVarColor] = useState("");
  const [newVarStorage, setNewVarStorage] = useState("");
  const [newVarPriceEur, setNewVarPriceEur] = useState("");
  const [newVarStock, setNewVarStock] = useState("10");
  const [newVarSku, setNewVarSku] = useState("");
  const [varSaving, setVarSaving] = useState(false);

  // Category quick create
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catSaving, setCatSaving] = useState(false);

  // KPIs & Analytics (normalize XOF and USD back to EUR cents for mixed-currency accuracy)
  const toEurCents = (amount: number, curr?: string) => {
    const c = (curr || "EUR").toUpperCase();
    if (c === "XOF") return Math.round((amount / 655.957) * 100);
    if (c === "USD") return Math.round(amount / 1.08);
    return amount;
  };

  const paidRevenueCents = orders
    .filter((o) =>
      ["paid", "processing", "shipped", "delivered"].includes(o.status)
    )
    .reduce((sum, o) => sum + toEurCents(o.total_cents, o.currency), 0);
  const lowStockProducts = products.filter((p) => p.stock <= 5);
  const lowStockCount = lowStockProducts.length;
  const totalCatalogViews = products.reduce(
    (sum, p) => sum + (p.views_count || 0),
    0
  );
  const topViewedProducts = [...products]
    .sort((a, b) => (b.views_count || 0) - (a.views_count || 0))
    .slice(0, 5);

  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - idx));
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("fr-FR", {
      weekday: "short",
      day: "numeric",
    });
    const dayOrders = orders.filter(
      (o) => (o.created_at || "").slice(0, 10) === key
    );
    const revenueCents = dayOrders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + o.total_cents, 0);
    return { key, label, count: dayOrders.length, revenueCents };
  });
  const maxDayOrders = Math.max(1, ...last7Days.map((d) => d.count));

  const handleExportOrdersCsv = () => {
    const headers = [
      "Numero",
      "Date",
      "Client",
      "Email",
      "Telephone",
      "Statut",
      "Paiement",
      "Montant",
      "Devise",
      "Suivi",
    ];
    const escapeCell = (val: string | number | null | undefined) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = orders.map((o) => [
      o.order_number,
      new Date(o.created_at).toLocaleString("fr-FR"),
      o.customer_name,
      o.customer_email,
      o.customer_phone || "",
      ORDER_STATUS_META[o.status]?.label || o.status,
      o.payment_channel || o.payment_provider || "STRIPE",
      o.currency === "XOF"
        ? o.total_cents
        : (o.total_cents / 100).toFixed(2),
      o.currency || "EUR",
      o.tracking_number
        ? `${o.tracking_carrier || ""} ${o.tracking_number}`.trim()
        : "",
    ]);

    const csv =
      "\uFEFF" +
      [headers, ...rows].map((r) => r.map(escapeCell).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `commandes-kanakomo-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openCreateModal = () => {
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || "",
    });
    setVariants([]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: ShopProduct) => {
    setForm({
      id: product.id,
      name: product.name,
      brand: product.brand,
      category_id: product.category_id || "",
      sku: product.sku,
      price_eur: (product.price_cents / 100).toString(),
      compare_at_eur: product.compare_at_price_cents
        ? (product.compare_at_price_cents / 100).toString()
        : "",
      stock: product.stock.toString(),
      image_url: product.image_url,
      short_description: product.short_description,
      description: product.description,
      featured: product.featured,
      is_active: product.is_active,
    });
    setVariants(
      [...(product.variants ?? [])].sort((a, b) => a.sort_order - b.sort_order)
    );
    setNewVarPriceEur((product.price_cents / 100).toString());
    setNewVarColor("");
    setNewVarStorage("");
    setNewVarStock("10");
    setNewVarSku("");
    setFormError(null);
    setModalOpen(true);
  };

  const handleAddVariant = async () => {
    if (!form.id) return;
    const labelParts = [newVarColor.trim(), newVarStorage.trim()].filter(Boolean);
    if (labelParts.length === 0 || !newVarSku.trim() || !newVarPriceEur) {
      setFormError("Renseignez au moins une couleur ou capacité, le prix et le SKU de la variante.");
      return;
    }
    setVarSaving(true);
    setFormError(null);

    const supabase = createClient();
    const { data, error } = await supabase
      .from("shop_product_variants")
      .insert({
        product_id: form.id,
        label: labelParts.join(" • "),
        color: newVarColor.trim() || null,
        storage: newVarStorage.trim() || null,
        price_cents: Math.round(parseFloat(newVarPriceEur) * 100),
        stock: Math.max(0, parseInt(newVarStock || "0", 10)),
        sku: newVarSku.trim().toUpperCase(),
        sort_order: variants.length + 1,
      })
      .select()
      .single();

    if (error) {
      setFormError(`Erreur variante : ${error.message}`);
      setVarSaving(false);
      return;
    }

    const created = data as ShopProductVariant;
    const nextVariants = [...variants, created];
    setVariants(nextVariants);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === form.id ? { ...p, variants: nextVariants } : p
      )
    );
    setNewVarColor("");
    setNewVarStorage("");
    setNewVarSku("");
    setVarSaving(false);
    router.refresh();
  };

  const handleDeleteVariant = async (variantId: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("shop_product_variants")
      .delete()
      .eq("id", variantId);

    if (!error) {
      const nextVariants = variants.filter((v) => v.id !== variantId);
      setVariants(nextVariants);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === form.id ? { ...p, variants: nextVariants } : p
        )
      );
      router.refresh();
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    const priceCents = Math.round(parseFloat(form.price_eur || "0") * 100);
    const compareAtCents = form.compare_at_eur
      ? Math.round(parseFloat(form.compare_at_eur) * 100)
      : null;

    if (isNaN(priceCents) || priceCents < 0) {
      setFormError("Prix invalide.");
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: form.id
        ? undefined
        : `${slugify(form.name)}-${Math.floor(100 + Math.random() * 900)}`,
      brand: form.brand.trim(),
      category_id: form.category_id || null,
      sku: form.sku.trim().toUpperCase(),
      price_cents: priceCents,
      compare_at_price_cents: compareAtCents,
      stock: Math.max(0, parseInt(form.stock || "0", 10)),
      image_url: form.image_url.trim(),
      gallery_urls: [form.image_url.trim()],
      short_description: form.short_description.trim(),
      description: form.description.trim(),
      featured: form.featured,
      is_active: form.is_active,
    };

    const supabase = createClient();

    if (form.id) {
      const { slug: _ignore, ...updatePayload } = payload;
      void _ignore;
      const { data, error } = await supabase
        .from("shop_products")
        .update(updatePayload)
        .eq("id", form.id)
        .select()
        .single();

      if (error) {
        setFormError(error.message);
        setSaving(false);
        return;
      }

      setProducts((prev) =>
        prev.map((p) => (p.id === form.id ? (data as ShopProduct) : p))
      );
    } else {
      const { data, error } = await supabase
        .from("shop_products")
        .insert(payload)
        .select()
        .single();

      if (error) {
        setFormError(error.message);
        setSaving(false);
        return;
      }

      setProducts((prev) => [data as ShopProduct, ...prev]);
    }

    setSaving(false);
    setModalOpen(false);
    router.refresh();
  };

  const handleDeleteProduct = async (product: ShopProduct) => {
    if (!confirm(`Supprimer définitivement « ${product.name} » ?`)) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("shop_products")
      .delete()
      .eq("id", product.id);
    if (!error) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      router.refresh();
    }
  };

  const handleToggleActive = async (product: ShopProduct) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("shop_products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id)
      .select()
      .single();

    if (!error && data) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? (data as ShopProduct) : p))
      );
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    status: OrderStatus
  ) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("shop_orders")
      .update({ status })
      .eq("id", orderId);

    if (!error) {
      const targetOrder = orders.find((o) => o.id === orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      if (targetOrder?.user_id) {
        const label = ORDER_STATUS_META[status]?.label || status;
        const formatted = formatPrice(
          targetOrder.total_cents,
          targetOrder.currency || "XOF"
        );
        const channelLabel =
          targetOrder.payment_channel === "WAVE"
            ? "Wave"
            : targetOrder.payment_channel === "ORANGE_MONEY"
              ? "Orange Money"
              : targetOrder.payment_channel === "MOBICASH"
                ? "Mobicash"
                : targetOrder.payment_channel === "CASH_ON_DELIVERY"
                  ? "Paiement à la livraison"
                  : "Carte";

        void supabase.from("shop_notifications").insert({
          audience: "user",
          user_id: targetOrder.user_id,
          kind: "order",
          title: `Commande ${targetOrder.order_number} : ${label}`,
          body:
            status === "paid"
              ? `Votre paiement ${channelLabel} de ${formatted} est confirmé par Mohamed Kanakomo !`
              : `Le statut de votre commande a été mis à jour par Mohamed Kanakomo (${label}).`,
          url: "/account",
        });

        if (status === "paid") {
          const {
            data: { user: adminUser },
          } = await supabase.auth.getUser();
          if (adminUser) {
            void supabase.from("shop_messages").insert({
              conversation_user_id: targetOrder.user_id,
              sender_id: adminUser.id,
              sender_name: "Mohamed Kanakomo",
              sender_role: "admin",
              message_type: "text",
              content: `✅ Bonjour ${targetOrder.customer_name}, j'ai bien reçu et validé votre paiement ${channelLabel} de ${formatted} pour la commande ${targetOrder.order_number}. Votre colis est en préparation !`,
              is_read: false,
            });
          }
        }
      }
      router.refresh();
    }
  };

  const handleSaveTracking = async (order: ShopOrder) => {
    const draft = trackingDrafts[order.id];
    if (!draft) return;
    setTrackingSavingId(order.id);
    const supabase = createClient();
    const { error } = await supabase
      .from("shop_orders")
      .update({
        tracking_carrier: draft.carrier,
        tracking_number: draft.number.trim() || null,
      })
      .eq("id", order.id);

    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                tracking_carrier: draft.carrier,
                tracking_number: draft.number.trim() || null,
              }
            : o
        )
      );
      if (draft.number.trim()) {
        void fetch(`/api/admin/orders/${order.id}/notify`, {
          method: "POST",
        });
      }
      router.refresh();
    }
    setTrackingSavingId(null);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponSaving(true);
    const supabase = createClient();
    const numericVal = parseFloat(couponValue || "0");
    const discountValue =
      couponType === "percent"
        ? Math.min(90, Math.max(1, Math.round(numericVal)))
        : Math.max(100, Math.round(numericVal * 100));

    const { data, error } = await supabase
      .from("shop_coupons")
      .insert({
        code: couponCode.trim().toUpperCase(),
        discount_type: couponType,
        discount_value: discountValue,
        min_order_cents: Math.max(
          0,
          Math.round(parseFloat(couponMinEur || "0") * 100)
        ),
        is_active: true,
      })
      .select()
      .single();

    if (!error && data) {
      setCoupons((prev) => [data as ShopCoupon, ...prev]);
      setCouponCode("");
      router.refresh();
    }
    setCouponSaving(false);
  };

  const handleToggleCoupon = async (coupon: ShopCoupon) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("shop_coupons")
      .update({ is_active: !coupon.is_active })
      .eq("id", coupon.id)
      .select()
      .single();
    if (!error && data) {
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? (data as ShopCoupon) : c))
      );
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("shop_coupons")
      .delete()
      .eq("id", couponId);
    if (!error) {
      setCoupons((prev) => prev.filter((c) => c.id !== couponId));
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserSaving(true);
    setUserErr(null);
    setUserMsg(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          role: isSuperAdmin ? newUserRole : "client",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUserErr(data.error || "Impossible de créer l'utilisateur.");
      } else if (data.user) {
        setUsers((prev) => [data.user as AdminUserSummary, ...prev]);
        setNewUserName("");
        setNewUserEmail("");
        setNewUserPassword("");
        setNewUserRole("client");
        setUserMsg(
          `Compte ${data.user.isAdmin ? "Administrateur" : "Client"} créé pour ${data.user.email}.`
        );
      }
    } catch {
      setUserErr("Erreur réseau.");
    } finally {
      setUserSaving(false);
    }
  };

  const handleToggleUserAdmin = async (target: AdminUserSummary) => {
    if (target.isSuperAdmin || !isSuperAdmin) return;
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: target.id,
        makeAdmin: !target.isAdmin,
      }),
    });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === target.id ? { ...u, isAdmin: !u.isAdmin } : u
        )
      );
    }
  };

  const handleUploadAdVideo = async (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      alert("La vidéo ne doit pas dépasser 50 Mo.");
      return;
    }
    setAdUploadingVideo(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const path = `ads/video-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("shop-ads-media")
        .upload(path, file, { upsert: true });
      if (!error) {
        const { data } = supabase.storage
          .from("shop-ads-media")
          .getPublicUrl(path);
        setAdVideoUrl(data.publicUrl);
        setAdMediaType("video");
      } else {
        alert(`Erreur upload vidéo : ${error.message}`);
      }
    } finally {
      setAdUploadingVideo(false);
    }
  };

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adTitle.trim() || !adSubtitle.trim()) return;
    setAdSaving(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("shop_ads")
      .insert({
        title: adTitle.trim(),
        subtitle: adSubtitle.trim(),
        badge_text:
          adBadge.trim() ||
          (adMediaType === "video" ? "PUBLICITÉ VIDÉO" : "PUBLICITÉ"),
        cta_label: adCtaLabel.trim() || "Découvrir",
        cta_href: adCtaHref.trim() || "/products",
        placement: adPlacement,
        media_type: adMediaType,
        image_url: adImageUrl.trim() || null,
        video_url: adMediaType === "video" ? adVideoUrl.trim() || null : null,
        is_active: true,
        sort_order: ads.length + 1,
      })
      .select()
      .single();

    if (!error && data) {
      setAds((prev) => [...prev, data as ShopAd]);
      setAdTitle("");
      setAdSubtitle("");
      setAdImageUrl("");
      setAdVideoUrl("");
      router.refresh();
    }
    setAdSaving(false);
  };

  const handleToggleAd = async (ad: ShopAd) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("shop_ads")
      .update({ is_active: !ad.is_active })
      .eq("id", ad.id)
      .select()
      .single();
    if (!error && data) {
      setAds((prev) => prev.map((a) => (a.id === ad.id ? (data as ShopAd) : a)));
      router.refresh();
    }
  };

  const handleDeleteAd = async (adId: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("shop_ads").delete().eq("id", adId);
    if (!error) {
      setAds((prev) => prev.filter((a) => a.id !== adId));
      router.refresh();
    }
  };

  const handleBroadcastPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setPushSending(true);
    setPushResult(null);
    try {
      const res = await fetch("/api/admin/push/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pushTitle.trim(),
          body: pushBody.trim(),
          url: pushUrl.trim() || "/products",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPushResult(data.error || "Erreur lors de l'envoi push.");
      } else {
        setPushResult(
          data.message ||
            `Notification publicitaire envoyée à ${data.sent}/${data.total} appareil(s) !`
        );
      }
    } catch {
      setPushResult("Erreur réseau lors de la diffusion push.");
    } finally {
      setPushSending(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    setSettingsMsg(null);
    const supabase = createClient();
    const { error } = await supabase.from("shop_settings").upsert({
      id: "default",
      store_name: settings.store_name.trim(),
      store_tagline: settings.store_tagline.trim(),
      owner_name: settings.owner_name.trim(),
      contact_email: settings.contact_email.trim(),
      whatsapp_number: settings.whatsapp_number.trim(),
      default_currency: settings.default_currency,
      free_shipping_threshold_cents: settings.free_shipping_threshold_cents,
      standard_shipping_cents: settings.standard_shipping_cents,
      stripe_enabled: settings.stripe_enabled,
      orange_money_enabled: settings.orange_money_enabled,
      wave_enabled: settings.wave_enabled,
      mobicash_enabled: settings.mobicash_enabled,
      cod_enabled: settings.cod_enabled ?? true,
      maintenance_mode: settings.maintenance_mode,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      setSettingsMsg(`Erreur : ${error.message}`);
    } else {
      setSettingsMsg("Paramètres de l'application enregistrés avec succès !");
      router.refresh();
    }
    setSettingsSaving(false);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setCatSaving(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("shop_categories")
      .insert({
        name: catName.trim(),
        slug: slugify(catName.trim()),
        description: catDesc.trim() || null,
        sort_order: categories.length + 1,
      })
      .select()
      .single();

    if (!error && data) {
      setCategories((prev) => [...prev, data as ShopCategory]);
      setCatName("");
      setCatDesc("");
      router.refresh();
    }
    setCatSaving(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Administration Kanakomo Beauté
          </p>
          <h1 className="mt-1 text-3xl font-bold text-white">
            Tableau de bord
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Admin
          </Link>
          <a
            href="https://facture-kanakomo-boutique.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/25"
          >
            <FileText className="h-4 w-4" />
            Facture Kanakomo
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nouveau produit
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Chiffre d&apos;affaires validé</span>
            <Euro className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {formatPrice(paidRevenueCents)}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Commandes totales</span>
            <ShoppingCart className="h-4 w-4 text-orange-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{orders.length}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Produits au catalogue</span>
            <Package className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {products.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Alertes stock faible (≤ 5)</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{lowStockCount}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-white/10 pb-3">
        {[
          { id: "stats" as Tab, label: "Statistiques & Stocks", icon: BarChart3 },
          { id: "products" as Tab, label: `Produits (${products.length})`, icon: Package },
          { id: "orders" as Tab, label: `Commandes (${orders.length})`, icon: ShoppingCart },
          { id: "inquiries" as Tab, label: `Demandes (${inquiries.length})`, icon: Inbox },
          { id: "coupons" as Tab, label: `Codes promo (${coupons.length})`, icon: Tag },
          { id: "ads" as Tab, label: `Publicités & Push (${ads.length})`, icon: Megaphone },
          { id: "categories" as Tab, label: `Rayons (${categories.length})`, icon: Layers },
          { id: "users" as Tab, label: `Utilisateurs & Admins (${users.length})`, icon: Users },
          { id: "settings" as Tab, label: "Paramètres", icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
                tab === t.id
                  ? "bg-orange-500 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Stats & Low Stock Tab */}
      {tab === "stats" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-amber-400" />
                Performances & Export comptable
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Vues totales du catalogue :{" "}
                <strong className="text-white">
                  {totalCatalogViews.toLocaleString("fr-FR")}
                </strong>{" "}
                • Abonnés Push actifs :{" "}
                <strong className="text-emerald-400">
                  {pushSubscriberCount}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Exporter les commandes (CSV)
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* 7-day activity chart */}
            <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Commandes des 7 derniers jours
                </h3>
                <span className="text-xs text-zinc-500">Temps réel</span>
              </div>
              <div className="mt-6 grid grid-cols-7 gap-2 items-end h-44">
                {last7Days.map((day) => {
                  const pct = Math.max(
                    8,
                    Math.round((day.count / maxDayOrders) * 100)
                  );
                  return (
                    <div
                      key={day.key}
                      className="flex flex-col items-center gap-2 h-full justify-end"
                    >
                      <span className="text-[11px] font-semibold text-amber-300">
                        {day.count}
                      </span>
                      <div className="w-full max-w-[36px] rounded-t-lg bg-zinc-800 overflow-hidden flex items-end h-28">
                        <div
                          className="w-full rounded-t-lg bg-gradient-to-t from-orange-600 to-amber-400 transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-zinc-400 text-center leading-tight">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top 5 most viewed products */}
            <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Eye className="h-4 w-4 text-sky-400" />
                  Top 5 produits les plus vus
                </h3>
                <span className="text-xs text-zinc-500">Intérêt clients</span>
              </div>
              <div className="mt-4 space-y-3">
                {topViewedProducts.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-zinc-950/60 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-xs font-bold text-amber-300">
                        {idx + 1}
                      </span>
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-9 w-9 shrink-0 rounded-lg object-cover border border-white/10"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {formatPrice(p.price_cents)} • Stock : {p.stock}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-300">
                      {(p.views_count || 0).toLocaleString("fr-FR")} vues
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Low stock alerts panel */}
          <div className="rounded-2xl border border-amber-500/25 bg-zinc-900/60 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                Alertes de stock faible (≤ 5 unités)
              </h3>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                {lowStockProducts.length} produit(s)
              </span>
            </div>

            {lowStockProducts.length === 0 ? (
              <p className="mt-4 text-xs text-emerald-400">
                Tous vos produits disposent d&apos;un stock confortable (&gt; 5 unités).
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-zinc-950/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-amber-400">
                        Reste {p.stock} unité(s)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 cursor-pointer"
                    >
                      Réapprovisionner
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Products Tab */}
      {tab === "products" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-zinc-900/50">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-white/10 bg-zinc-900/80 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Produit</th>
                <th className="px-5 py-3.5">SKU</th>
                <th className="px-5 py-3.5">Prix</th>
                <th className="px-5 py-3.5">Stock</th>
                <th className="px-5 py-3.5">Statut</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-11 w-11 rounded-lg object-cover border border-white/10"
                      />
                      <div>
                        <p className="font-medium text-white">{product.name}</p>
                        <div className="flex items-center gap-2 text-xs text-zinc-400">
                          <span>{product.brand}</span>
                          {product.variants && product.variants.length > 0 && (
                            <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-300">
                              {product.variants.length} variantes
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-400">
                    {product.sku}
                  </td>
                  <td className="px-5 py-4 font-semibold text-white">
                    {formatPrice(product.price_cents, product.currency)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`font-semibold ${
                        product.stock <= 5
                          ? "text-amber-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleToggleActive(product)}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium cursor-pointer ${
                        product.is_active
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                          : "border-zinc-700 bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {product.is_active ? "Actif" : "Masqué"}
                    </button>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openEditModal(product)}
                        className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-orange-500/40 hover:text-orange-400 cursor-pointer"
                        title="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product)}
                        className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders Tab */}
      {tab === "orders" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-zinc-900/50">
          {orders.length === 0 ? (
            <div className="p-12 text-center text-sm text-zinc-400">
              Aucune commande enregistrée pour le moment.
            </div>
          ) : (
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-white/10 bg-zinc-900/80 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-5 py-3.5">N° Commande</th>
                  <th className="px-5 py-3.5">Client & Tél</th>
                  <th className="px-5 py-3.5">Paiement</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Statut</th>
                  <th className="px-5 py-3.5">Suivi colis</th>
                  <th className="px-5 py-3.5">Facture App</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {orders.map((order) => {
                  const draft = trackingDrafts[order.id] ?? {
                    carrier: "Colissimo",
                    number: "",
                  };
                  const channel =
                    order.payment_channel ||
                    (order.payment_provider === "cod"
                      ? "CASH_ON_DELIVERY"
                      : "STRIPE_CARD");
                  return (
                    <tr key={order.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-white">
                          {order.order_number}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {formatDate(order.created_at)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {order.customer_name}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {order.customer_email}
                        </p>
                        {order.customer_phone && (
                          <p className="mt-0.5 font-mono text-xs font-semibold text-emerald-400">
                            {order.customer_phone}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            channel === "WAVE"
                              ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                              : channel === "ORANGE_MONEY"
                                ? "border-orange-500/40 bg-orange-500/15 text-orange-300"
                                : channel === "MOBICASH"
                                  ? "border-teal-500/40 bg-teal-500/15 text-teal-300"
                                  : channel === "CASH_ON_DELIVERY"
                                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                    : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {channel === "CASH_ON_DELIVERY"
                            ? "LIVRAISON CASH"
                            : channel === "STRIPE_CARD"
                              ? "CARTE"
                              : channel.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-white">
                        {formatPrice(order.total_cents, order.currency)}
                        {order.coupon_code && (
                          <span className="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                            {order.coupon_code}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1.5">
                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleOrderStatusChange(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white focus:border-orange-500 focus:outline-none"
                          >
                            {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
                              <option key={key} value={key}>
                                {meta.label}
                              </option>
                            ))}
                          </select>
                          {(order.status === "pending" ||
                            order.status === "processing") && (
                            <button
                              type="button"
                              onClick={() => {
                                const amt = formatPrice(
                                  order.total_cents,
                                  order.currency
                                );
                                if (
                                  window.confirm(
                                    `Confirmez-vous avoir réellement reçu ${amt} sur votre solde (${channel}) avant de marquer la commande ${order.order_number} comme PAYÉE ?`
                                  )
                                ) {
                                  void handleOrderStatusChange(order.id, "paid");
                                }
                              }}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500 hover:text-zinc-950 transition cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              J&apos;ai reçu l&apos;argent ({channel === "WAVE" ? "Wave" : "Payée"})
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={draft.carrier}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: { ...draft, carrier: e.target.value },
                              }))
                            }
                            className="rounded-lg border border-white/10 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200 focus:border-orange-500 focus:outline-none"
                          >
                            <option value="Colissimo">Colissimo</option>
                            <option value="Chronopost">Chronopost</option>
                            <option value="DHL">DHL</option>
                            <option value="UPS">UPS</option>
                          </select>
                          <input
                            type="text"
                            value={draft.number}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: { ...draft, number: e.target.value },
                              }))
                            }
                            placeholder="N° suivi"
                            className="w-28 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={trackingSavingId === order.id}
                            onClick={() => handleSaveTracking(order)}
                            title="Enregistrer le suivi et notifier le client"
                            className="rounded-lg bg-orange-500/20 p-1.5 text-orange-300 hover:bg-orange-500 hover:text-white transition cursor-pointer"
                          >
                            {trackingSavingId === order.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Truck className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {order.external_invoice_id ? (
                          <a
                            href="https://facture-kanakomo-boutique.com"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <Check className="h-3 w-3" />
                            Synchronisée ↗
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled={syncingInvoiceId === order.id}
                            onClick={() => void handleSyncOrderInvoice(order.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
                          >
                            {syncingInvoiceId === order.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                            Créer facture
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Inquiries Tab */}
      {tab === "inquiries" && (
        <div className="mt-6 space-y-3">
          {inquiries.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-12 text-center text-sm text-zinc-400">
              Aucune demande client envoyée via la page Contact pour le moment.
            </div>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-white">{inq.subject}</p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {inq.customer_name} • {inq.customer_email}
                      {inq.customer_phone ? ` • ${inq.customer_phone}` : ""} •{" "}
                      {formatDate(inq.created_at)}
                    </p>
                  </div>
                  <select
                    value={inq.status}
                    onChange={(e) =>
                      void handleInquiryStatus(
                        inq.id,
                        e.target.value as "new" | "replied" | "resolved"
                      )
                    }
                    className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="new">Nouveau</option>
                    <option value="replied">Répondu</option>
                    <option value="resolved">Résolu</option>
                  </select>
                </div>
                <p className="text-sm text-zinc-200 whitespace-pre-wrap">
                  {inq.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Coupons Tab */}
      {tab === "coupons" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCreateCoupon}
              className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-white">
                Créer un code promo
              </h2>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Code *
                </label>
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Ex. SOLDES20"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm uppercase text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Type
                  </label>
                  <select
                    value={couponType}
                    onChange={(e) =>
                      setCouponType(e.target.value as "percent" | "fixed")
                    }
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  >
                    <option value="percent">Pourcentage (%)</option>
                    <option value="fixed">Montant fixe (€)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Valeur ({couponType === "percent" ? "%" : "€"}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={couponValue}
                    onChange={(e) => setCouponValue(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Commande minimum (€)
                </label>
                <input
                  type="number"
                  min="0"
                  value={couponMinEur}
                  onChange={(e) => setCouponMinEur(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={couponSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
              >
                {couponSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Créer le coupon
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-white">
                      {coupon.code}
                    </span>
                    <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-xs font-semibold text-orange-300">
                      {coupon.discount_type === "percent"
                        ? `-${coupon.discount_value}%`
                        : `-${formatPrice(coupon.discount_value)}`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    Min. {formatPrice(coupon.min_order_cents)} •{" "}
                    {coupon.used_count} utilisation(s)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleCoupon(coupon)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      coupon.is_active
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-700 bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {coupon.is_active ? "Actif" : "Inactif"}
                  </button>
                  <button
                    onClick={() => handleDeleteCoupon(coupon.id)}
                    className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ads Tab */}
      {tab === "ads" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCreateAd}
              className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-white">
                Créer une publicité / bannière promo
              </h2>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Emplacement
                </label>
                <select
                  value={adPlacement}
                  onChange={(e) =>
                    setAdPlacement(
                      e.target.value as "top_bar" | "home_banner" | "catalog_banner"
                    )
                  }
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                >
                  <option value="top_bar">Barre d&apos;annonce (haut du site)</option>
                  <option value="home_banner">Bannière Page d&apos;accueil</option>
                  <option value="catalog_banner">Bannière Catalogue</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Badge (ex. PROMO, NOUVEAUTÉ)
                </label>
                <input
                  type="text"
                  value={adBadge}
                  onChange={(e) => setAdBadge(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Titre de la publicité *
                </label>
                <input
                  type="text"
                  required
                  value={adTitle}
                  onChange={(e) => setAdTitle(e.target.value)}
                  placeholder="Ex. Promo Pommades Karité -20%"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Texte / Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={adSubtitle}
                  onChange={(e) => setAdSubtitle(e.target.value)}
                  placeholder="Profitez de nos offres beauté..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Texte bouton
                  </label>
                  <input
                    type="text"
                    value={adCtaLabel}
                    onChange={(e) => setAdCtaLabel(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Lien cible
                  </label>
                  <input
                    type="text"
                    value={adCtaHref}
                    onChange={(e) => setAdCtaHref(e.target.value)}
                    placeholder="/products"
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Format média de la publicité
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdMediaType("image")}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      adMediaType === "image"
                        ? "border-amber-500 bg-amber-500/15 text-amber-300"
                        : "border-white/10 bg-zinc-950 text-zinc-400"
                    }`}
                  >
                    🖼️ Publicité Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdMediaType("video")}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      adMediaType === "video"
                        ? "border-amber-500 bg-amber-500/15 text-amber-300"
                        : "border-white/10 bg-zinc-950 text-zinc-400"
                    }`}
                  >
                    🎬 Publicité Vidéo
                  </button>
                </div>
              </div>

              {adMediaType === "video" ? (
                <div className="space-y-2.5 rounded-xl border border-amber-500/25 bg-zinc-950/70 p-3">
                  <label className="block text-xs font-medium text-amber-300">
                    Uploader une vidéo (MP4 / WebM / MOV, max 50 Mo)
                  </label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    disabled={adUploadingVideo}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadAdVideo(f);
                      e.target.value = "";
                    }}
                    className="w-full text-xs text-zinc-300"
                  />
                  {adUploadingVideo && (
                    <p className="flex items-center gap-1.5 text-xs text-amber-300">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Envoi de la vidéo vers Supabase Storage...
                    </p>
                  )}
                  <input
                    type="url"
                    value={adVideoUrl}
                    onChange={(e) => setAdVideoUrl(e.target.value)}
                    placeholder="Ou collez une URL vidéo MP4 / YouTube (https://...)"
                    className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    URL Image (optionnel)
                  </label>
                  <input
                    type="url"
                    value={adImageUrl}
                    onChange={(e) => setAdImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={adSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
              >
                {adSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Publier la publicité
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {/* Background Push Notification Broadcaster */}
            <form
              onSubmit={handleBroadcastPush}
              className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Bell className="h-4 w-4" />
                  Diffuser une notification Push publicitaire (même site fermé)
                </h3>
                <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  {pushSubscriberCount} appareil(s) abonné(s)
                </span>
              </div>
              <p className="text-xs text-zinc-300">
                Envoie instantanément une notification système sur les téléphones Android, iOS (PWA) et PC Windows abonnés, même si l&apos;utilisateur n&apos;a pas ouvert la boutique.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                  placeholder="Titre de la notification"
                  className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={pushUrl}
                  onChange={(e) => setPushUrl(e.target.value)}
                  placeholder="Lien (/products)"
                  className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <textarea
                rows={2}
                required
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                placeholder="Message publicitaire..."
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={pushSending}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                >
                  {pushSending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                  Envoyer la pub à tous les abonnés
                </button>
                {pushResult && (
                  <span className="text-xs font-medium text-emerald-300">
                    {pushResult}
                  </span>
                )}
              </div>
            </form>

            {/* WhatsApp Status 6-Part Promo Video Pack for Mohamed Kanakomo */}
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-emerald-300">
                    🎬 Pack Statuts WhatsApp (6 Parties • Format 9:16)
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    Téléchargez les 6 parties tutoriel + pub sur votre téléphone pour les publier dans votre Statut WhatsApp !
                  </p>
                </div>
                <a
                  href="/videos/promo-complete-whatsapp-9x16.mp4"
                  download="Kanakomo-Beaute-Video-Complete-9x16.mp4"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Vidéo complète (33 s)
                </a>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { n: 1, title: "1/6 • Accueil Kanakomo Beauté" },
                  { n: 2, title: "2/6 • Choisir vos 24 soins" },
                  { n: 3, title: "3/6 • Panier & Codes Promo" },
                  { n: 4, title: "4/6 • Paiement FCFA / Mobile Money" },
                  { n: 5, title: "5/6 • WhatsApp Direct & Vocaux" },
                  { n: 6, title: "6/6 • Livraison, Facture & Lien" },
                ].map((clip) => (
                  <a
                    key={clip.n}
                    href={`/videos/statut-whatsapp-${clip.n}.mp4`}
                    download={`Kanakomo-Statut-WhatsApp-Partie-${clip.n}.mp4`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2.5 text-xs text-white transition hover:border-emerald-400"
                  >
                    <span className="truncate font-medium">{clip.title}</span>
                    <Download className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  </a>
                ))}
              </div>
            </div>

            <div className="space-y-3">
            {ads.map((ad) => (
              <div
                key={ad.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-4"
              >
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                      {ad.placement}
                    </span>
                    {ad.media_type === "video" && (
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                        🎬 VIDÉO
                      </span>
                    )}
                    <span className="text-xs text-zinc-500">{ad.badge_text}</span>
                  </div>
                  <p className="mt-1 font-semibold text-white">{ad.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-400 line-clamp-2">
                    {ad.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleAd(ad)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      ad.is_active
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-700 bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {ad.is_active ? "Active" : "Masquée"}
                  </button>
                  <button
                    onClick={() => handleDeleteAd(ad.id)}
                    className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            </div>
          </div>
        </div>
      )}

      {/* Categories Tab */}
      {tab === "categories" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCreateCategory}
              className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-white">
                Ajouter une catégorie
              </h2>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ex. Gaming & VR"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Courte description..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={catSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
              >
                {catSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Créer
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-zinc-900/50 p-4"
              >
                <div>
                  <p className="font-semibold text-white">{cat.name}</p>
                  <p className="text-xs text-zinc-400">/{cat.slug}</p>
                </div>
                <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-300">
                  {products.filter((p) => p.category_id === cat.id).length}{" "}
                  produits
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users & Admins Tab */}
      {tab === "users" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCreateUser}
              className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-white">
                  Inscrire un utilisateur ou administrateur
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Vous êtes l&apos;administrateur principal. Les inscriptions publiques sur{" "}
                  <code className="text-amber-300">/register</code> créent uniquement des comptes clients.
                </p>
              </div>

              {userErr && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {userErr}
                </p>
              )}
              {userMsg && (
                <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {userMsg}
                </p>
              )}

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Ex. Aminata Diallo"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="client@exemple.com"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Mot de passe *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Minimum 6 caractères"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Rôle du compte
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) =>
                    setNewUserRole(e.target.value as "client" | "admin")
                  }
                  disabled={!isSuperAdmin}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                >
                  <option value="client">Client (acheteur uniquement)</option>
                  {isSuperAdmin && (
                    <option value="admin">Administrateur boutique</option>
                  )}
                </select>
              </div>

              <button
                type="submit"
                disabled={userSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
              >
                {userSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Créer le compte
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {users.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
                Ajoutez <code>SUPABASE_SERVICE_ROLE_KEY</code> pour lister et
                gérer les comptes utilisateurs ici.
              </div>
            ) : (
              users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-900/50 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white">{u.fullName}</p>
                      {u.isSuperAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          <ShieldCheck className="h-3 w-3" />
                          Admin Principal
                        </span>
                      ) : u.isAdmin ? (
                        <span className="rounded-full border border-orange-500/30 bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-orange-300">
                          Admin
                        </span>
                      ) : (
                        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-zinc-400">
                          Client
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400">{u.email}</p>
                  </div>

                  {isSuperAdmin && !u.isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => handleToggleUserAdmin(u)}
                      className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-orange-500/40 hover:text-white cursor-pointer"
                    >
                      {u.isAdmin ? "Retirer Admin" : "Promouvoir Admin"}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {tab === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 max-w-3xl rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-6"
        >
          <div>
            <h2 className="text-lg font-bold text-white">
              Paramètres complets de l&apos;application
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Réservé exclusivement à l&apos;administrateur principal : Mohamed Kanakomo.
            </p>
          </div>

          {settingsMsg && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
              {settingsMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Nom de la boutique
              </label>
              <input
                type="text"
                value={settings.store_name}
                onChange={(e) =>
                  setSettings({ ...settings, store_name: e.target.value })
                }
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Administrateur principal
              </label>
              <input
                type="text"
                value={settings.owner_name}
                onChange={(e) =>
                  setSettings({ ...settings, owner_name: e.target.value })
                }
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              Slogan / Description courte
            </label>
            <input
              type="text"
              value={settings.store_tagline}
              onChange={(e) =>
                setSettings({ ...settings, store_tagline: e.target.value })
              }
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Email de contact
              </label>
              <input
                type="email"
                value={settings.contact_email}
                onChange={(e) =>
                  setSettings({ ...settings, contact_email: e.target.value })
                }
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Numéro WhatsApp
              </label>
              <input
                type="tel"
                value={settings.whatsapp_number}
                onChange={(e) =>
                  setSettings({ ...settings, whatsapp_number: e.target.value })
                }
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Devise par défaut
              </label>
              <select
                value={settings.default_currency}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    default_currency: e.target.value as SupportedCurrency,
                  })
                }
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              >
                <option value="XOF">Franc CFA (XOF)</option>
                <option value="EUR">Euro (EUR)</option>
                <option value="USD">Dollar (USD)</option>
              </select>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Moyens de paiement activés
            </p>
            <div className="grid gap-3 sm:grid-cols-2 text-sm text-zinc-200">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.stripe_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, stripe_enabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-amber-500"
                />
                Cartes bancaires & prépayées (Stripe)
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.orange_money_enabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      orange_money_enabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-orange-500"
                />
                Orange Money (API CinetPay)
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.wave_enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, wave_enabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-sky-500"
                />
                Wave (API CinetPay)
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.mobicash_enabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      mobicash_enabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-500"
                />
                Mobicash / Moov Money (API CinetPay)
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer sm:col-span-2">
                <input
                  type="checkbox"
                  checked={settings.cod_enabled ?? true}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cod_enabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="inline-flex items-center gap-1.5">
                  <Banknote className="h-4 w-4 text-emerald-400" />
                  Paiement à la livraison (Cash on Delivery)
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-white/10 pt-4">
            <button
              type="submit"
              disabled={settingsSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
            >
              {settingsSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Enregistrer les paramètres
            </button>
          </div>
        </form>
      )}

      {/* Create / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm">
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="text-lg font-bold text-white">
                {form.id ? "Modifier le produit" : "Nouveau produit"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Nom du produit *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Marque *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.brand}
                    onChange={(e) =>
                      setForm({ ...form, brand: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Catégorie
                  </label>
                  <select
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  >
                    <option value="">Aucune</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    SKU *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="VT-XXX-001"
                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Prix (€) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.price_eur}
                    onChange={(e) =>
                      setForm({ ...form, price_eur: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Prix barré (€, optionnel)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.compare_at_eur}
                    onChange={(e) =>
                      setForm({ ...form, compare_at_eur: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <ProductImageUpload
                value={form.image_url}
                onChange={(url) => setForm({ ...form, image_url: url })}
              />

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Description courte *
                </label>
                <input
                  type="text"
                  required
                  value={form.short_description}
                  onChange={(e) =>
                    setForm({ ...form, short_description: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Description complète *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1 text-sm text-zinc-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-orange-500"
                  />
                  Mettre en vedette (Accueil)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm({ ...form, is_active: e.target.checked })
                    }
                    className="h-4 w-4 accent-orange-500"
                  />
                  Produit actif dans le catalogue
                </label>
              </div>

              {/* Variants Manager (when editing an existing product) */}
              {form.id && (
                <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-orange-400">
                      Variantes produit ({variants.length})
                    </h3>
                    <span className="text-[11px] text-zinc-500">
                      Couleur, stockage, prix et stock par variante
                    </span>
                  </div>

                  {variants.length > 0 && (
                    <ul className="divide-y divide-white/5 rounded-xl border border-white/10 bg-zinc-950/70">
                      {variants.map((v) => (
                        <li
                          key={v.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-medium text-white">
                              {v.label}
                            </span>
                            <span className="ml-2 font-mono text-[11px] text-zinc-500">
                              {v.sku}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-zinc-200">
                              {formatPrice(v.price_cents)}
                            </span>
                            <span className="text-zinc-400">
                              Stock: {v.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteVariant(v.id)}
                              className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="grid gap-2 sm:grid-cols-5">
                    <input
                      type="text"
                      value={newVarColor}
                      onChange={(e) => setNewVarColor(e.target.value)}
                      placeholder="Couleur (ex. Noir)"
                      className="rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newVarStorage}
                      onChange={(e) => setNewVarStorage(e.target.value)}
                      placeholder="Capacité (ex. 256 Go)"
                      className="rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={newVarPriceEur}
                      onChange={(e) => setNewVarPriceEur(e.target.value)}
                      placeholder="Prix €"
                      className="rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={newVarStock}
                      onChange={(e) => setNewVarStock(e.target.value)}
                      placeholder="Stock"
                      className="rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newVarSku}
                        onChange={(e) => setNewVarSku(e.target.value)}
                        placeholder="SKU"
                        className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={varSaving}
                        onClick={handleAddVariant}
                        className="shrink-0 rounded-lg bg-orange-500 px-2.5 py-2 text-xs font-semibold text-white hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
                        title="Ajouter variante"
                      >
                        {varSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
