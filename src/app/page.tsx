import Link from "next/link";
import { ArrowRight, Sparkles, Leaf, ShieldCheck, Heart, HelpCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/products/ProductCard";
import { AdBanner } from "@/components/ads/AdBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatPrice } from "@/lib/format";
import {
  HOME_FAQS,
  buildFaqJsonLd,
  buildItemListJsonLd,
} from "@/lib/seo";
import type { ShopAd, ShopCategory, ShopProduct } from "@/types/shop";

export default async function HomePage() {
  const supabase = await createClient();

  const [{ data: categoriesData }, { data: featuredData }, { data: adsData }] =
    await Promise.all([
      supabase
        .from("shop_categories")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("shop_products")
        .select("*")
        .eq("is_active", true)
        .eq("featured", true)
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("shop_ads")
        .select("*")
        .eq("is_active", true)
        .eq("placement", "home_banner")
        .order("sort_order", { ascending: true })
        .limit(2),
    ]);

  const categories = (categoriesData ?? []) as ShopCategory[];
  const featuredProducts = (featuredData ?? []) as ShopProduct[];
  const homeAds = (adsData ?? []) as ShopAd[];
  const heroProduct =
    featuredProducts.find((p) => p.slug === "pommade-royale-karite-pur") ??
    featuredProducts[0];

  return (
    <div>
      {featuredProducts.length > 0 && (
        <JsonLd
          data={buildItemListJsonLd(
            "Nos incontournables Kanakomo Beauté",
            featuredProducts
          )}
        />
      )}
      <JsonLd data={buildFaqJsonLd(HOME_FAQS)} />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="luxe-glow pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.28),_rgba(244,63,94,0.1)_40%,_transparent_68%)]" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-24 lg:px-8">
          <div className="luxe-fade-up min-w-0 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-200 shadow-lg shadow-amber-500/10">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Cosmétiques Naturels, Pommades & Produits Divers
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Révélez votre éclat avec nos{" "}
              <span className="luxe-gold-text">
                Pommades & Soins Beauté
              </span>
              .
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
              Beurre de karité pur, baumes réparateurs, sérums éclat, huiles
              capillaires, parfums orientaux et produits divers sélectionnés
              avec exigence. Livraison rapide et paiement sécurisé par carte
              bancaire, Orange Money, Wave, Mobicash ou à la livraison.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                href="/products"
                className="luxe-btn-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-orange-500/30 transition hover:scale-[1.02] active:scale-[0.98]"
              >
                Découvrir la boutique
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/products?category=pommades-baumes"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-amber-100 backdrop-blur transition hover:border-amber-400/60 hover:bg-zinc-900"
              >
                Voir les Pommades & Baumes
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-3 sm:gap-6 border-t border-white/10 pt-8 max-w-lg">
              <div>
                <p className="text-xl sm:text-2xl font-bold text-white">100%</p>
                <p className="text-xs text-zinc-400">Soins authentiques</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-white">50 €</p>
                <p className="text-xs text-zinc-400">Livraison offerte dès</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-white">4.9/5</p>
                <p className="text-xs text-zinc-400">Clients satisfaits</p>
              </div>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="luxe-float relative overflow-hidden rounded-3xl border border-amber-500/30 bg-zinc-900/85 p-3 shadow-2xl shadow-amber-500/15 ring-1 ring-white/10">
              <img
                src={heroProduct?.image_url || "/luxebeaute.webp"}
                alt={heroProduct?.name || "Pommade Royale au Beurre de Karité"}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <div className="mt-4 flex items-center justify-between gap-3 px-2 pb-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                    Coup de Cœur
                  </p>
                  <p className="text-sm sm:text-base font-bold text-white line-clamp-1">
                    {heroProduct?.name || "Pommade Royale au Beurre de Karité Pur"}
                  </p>
                </div>
                <Link
                  href={`/products/${heroProduct?.slug || "pommade-royale-karite-pur"}`}
                  className="shrink-0 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition"
                >
                  {heroProduct
                    ? `${formatPrice(heroProduct.price_cents, heroProduct.currency)} →`
                    : "Voir →"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Nos Univers
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Parcourir par rayon
            </h2>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-amber-400 hover:text-amber-300"
          >
            Tout voir →
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="luxe-card group relative overflow-hidden rounded-2xl aspect-[4/3] flex flex-col justify-end p-4 sm:p-5"
            >
              {cat.image_url && (
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="absolute inset-0 h-full w-full object-cover opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-75"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/50 to-transparent" />
              <div className="relative z-10">
                <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-zinc-300 line-clamp-2">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dynamic Advertising Banners */}
      {homeAds.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          {homeAds.map((ad) => (
            <AdBanner key={ad.id} ad={ad} />
          ))}
        </section>
      )}

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Sélection Kanakomo Beauté
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Nos incontournables
            </h2>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-amber-400 hover:text-amber-300"
          >
            Voir toute la boutique →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Value Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-amber-500/25 bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-950/35 p-8 sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <Leaf className="h-4 w-4" />
                Offre de Bienvenue • Code BIENVENUE10 (-10%)
              </div>
              <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                Des rituels de beauté naturels pour toute la famille
              </h2>
              <p className="mt-3 text-sm text-zinc-300 max-w-xl">
                Profitez de -10% immédiat avec le code{" "}
                <strong className="text-amber-300">BIENVENUE10</strong> ou -15%
                dès 60 € avec <strong className="text-amber-300">KANA15</strong>.
                Paiement sécurisé par carte bancaire ou carte prépayée.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link
                href="/products?category=divers-bien-etre"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Heart className="h-4 w-4" />
                Coffrets & Divers
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-950/60 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-900"
              >
                <ShieldCheck className="h-4 w-4 text-amber-400" />
                Créer mon compte
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SEO & GEO FAQ Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="border-t border-white/10 pt-12">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <HelpCircle className="h-3.5 w-3.5" />
              Questions Fréquentes
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Tout savoir sur Kanakomo Beauté
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {HOME_FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-white/10 bg-zinc-900/50 p-5 open:border-amber-500/30"
              >
                <summary className="cursor-pointer list-none text-sm font-semibold text-white flex items-center justify-between gap-3">
                  <span>{faq.question}</span>
                  <span className="text-amber-400 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}