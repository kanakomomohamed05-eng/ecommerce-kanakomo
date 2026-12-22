import type { Metadata } from "next";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/products/ProductCard";
import { AdBanner } from "@/components/ads/AdBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";
import type { ShopAd, ShopCategory, ShopProduct } from "@/types/shop";

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    sort?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const activeCategorySlug = params.category || "";
  const query = (params.q || "").trim();
  const sort = params.sort || "";

  let title = "Boutique Cosmétiques, Pommades & Produits Divers";
  let description =
    "Explorez le catalogue Kanakomo Beauté : pommades au beurre de karité pur, soins visage, huiles capillaires, parfums orientaux et produits divers. Livraison rapide 24/48h.";
  let canonical = "/products";
  let ogImage = DEFAULT_OG_IMAGE;

  if (activeCategorySlug) {
    const supabase = await createClient();
    const { data: cat } = await supabase
      .from("shop_categories")
      .select("name, slug, description, image_url")
      .eq("slug", activeCategorySlug)
      .maybeSingle();

    if (cat) {
      title = `${cat.name} — Boutique Cosmétiques & Soins`;
      description =
        cat.description ||
        `Découvrez notre sélection ${cat.name} chez ${SITE_NAME}. Livraison rapide et paiement sécurisé (Orange Money, Wave, Mobicash, Carte Bancaire).`;
      canonical = `/products?category=${cat.slug}`;
      if (cat.image_url) ogImage = toAbsoluteUrl(cat.image_url);
    }
  }

  if (query) {
    title = `Recherche « ${query} »`;
  }

  const shouldNoIndex = Boolean(query || sort);

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    ...(shouldNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: `${SITE_URL}${canonical}`,
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [ogImage],
    },
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const activeCategorySlug = params.category || "";
  const query = (params.q || "").trim();
  const sort = params.sort || "featured";

  const supabase = await createClient();
  const { data: categoriesData } = await supabase
    .from("shop_categories")
    .select("*")
    .order("sort_order", { ascending: true });

  const categories = (categoriesData ?? []) as ShopCategory[];
  const activeCategory = categories.find((c) => c.slug === activeCategorySlug);

  let productQuery = supabase
    .from("shop_products")
    .select("*")
    .eq("is_active", true);

  if (activeCategory) {
    productQuery = productQuery.eq("category_id", activeCategory.id);
  }

  if (query) {
    productQuery = productQuery.or(
      `name.ilike.%${query}%,brand.ilike.%${query}%,short_description.ilike.%${query}%`
    );
  }

  if (sort === "price_asc") {
    productQuery = productQuery.order("price_cents", { ascending: true });
  } else if (sort === "price_desc") {
    productQuery = productQuery.order("price_cents", { ascending: false });
  } else if (sort === "newest") {
    productQuery = productQuery.order("created_at", { ascending: false });
  } else {
    productQuery = productQuery
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });
  }

  const [{ data: productsData }, { data: catalogAdsData }] = await Promise.all([
    productQuery,
    supabase
      .from("shop_ads")
      .select("*")
      .eq("is_active", true)
      .eq("placement", "catalog_banner")
      .order("sort_order", { ascending: true })
      .limit(1),
  ]);
  const products = (productsData ?? []) as ShopProduct[];
  const catalogAd = ((catalogAdsData ?? []) as ShopAd[])[0] ?? null;

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = {
      category: activeCategorySlug || undefined,
      q: query || undefined,
      sort: sort !== "featured" ? sort : undefined,
      ...overrides,
    };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) next.set(k, v);
    });
    const qs = next.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  const breadcrumbItems = [
    { name: "Accueil", url: "/" },
    { name: "Catalogue", url: "/products" },
    ...(activeCategory
      ? [
          {
            name: activeCategory.name,
            url: `/products?category=${activeCategory.slug}`,
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbItems)} />
      {products.length > 0 && (
        <JsonLd
          data={buildItemListJsonLd(
            activeCategory
              ? `${activeCategory.name} — ${SITE_NAME}`
              : `Catalogue ${SITE_NAME}`,
            products
          )}
        />
      )}
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Boutique Kanakomo Beauté
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            {activeCategory ? activeCategory.name : "Tous nos soins, pommades & divers"}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {products.length} produit{products.length > 1 ? "s" : ""} disponible
            {products.length > 1 ? "s" : ""}
            {query ? ` pour « ${query} »` : ""}
          </p>
        </div>

        {/* Search & Sort */}
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <form action="/products" method="get" className="relative w-full sm:w-56">
            {activeCategorySlug && (
              <input type="hidden" name="category" value={activeCategorySlug} />
            )}
            {sort !== "featured" && (
              <input type="hidden" name="sort" value={sort} />
            )}
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Rechercher..."
              className="w-full rounded-xl border border-white/10 bg-zinc-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
            />
          </form>

          <div className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-zinc-900 p-1 text-xs sm:w-auto">
            <SlidersHorizontal className="ml-2 mr-1 h-3.5 w-3.5 shrink-0 text-zinc-500" />
            {[
              { id: "featured", label: "Populaires" },
              { id: "price_asc", label: "Prix ↑" },
              { id: "price_desc", label: "Prix ↓" },
              { id: "newest", label: "Nouveautés" },
            ].map((opt) => (
              <Link
                key={opt.id}
                href={buildUrl({
                  sort: opt.id === "featured" ? undefined : opt.id,
                })}
                className={`shrink-0 rounded-lg px-2.5 py-2 font-medium transition ${
                  sort === opt.id
                    ? "bg-orange-500 text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link
          href={buildUrl({ category: undefined })}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            !activeCategorySlug
              ? "bg-orange-500 text-white"
              : "border border-white/10 bg-zinc-900 text-zinc-300 hover:border-white/25 hover:text-white"
          }`}
        >
          Toutes les catégories
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={buildUrl({ category: cat.slug })}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeCategorySlug === cat.slug
                ? "bg-orange-500 text-white"
                : "border border-white/10 bg-zinc-900 text-zinc-300 hover:border-white/25 hover:text-white"
            }`}
          >
            {cat.name}
          </Link>
        ))}

        {(activeCategorySlug || query) && (
          <Link
            href="/products"
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            Réinitialiser
          </Link>
        )}
      </div>

      {/* Catalog Ad Banner */}
      {catalogAd && (
        <div className="mt-6">
          <AdBanner ad={catalogAd} />
        </div>
      )}

      {/* Grid */}
      {products.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-white/10 bg-zinc-900/50 p-16 text-center">
          <p className="text-lg font-semibold text-white">
            Aucun produit trouvé
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Essayez de modifier vos filtres ou votre terme de recherche.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400"
          >
            Voir tout le catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
