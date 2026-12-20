import Link from "next/link";
import { ArrowRight, Sparkles, Wifi, ShieldCheck, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/products/ProductCard";
import type { ShopCategory, ShopProduct } from "@/types/shop";

export default async function HomePage() {
  const supabase = await createClient();

  const [{ data: categoriesData }, { data: featuredData }] = await Promise.all([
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
  ]);

  const categories = (categoriesData ?? []) as ShopCategory[];
  const featuredProducts = (featuredData ?? []) as ShopProduct[];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(249,115,22,0.22),_transparent_55%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-24 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-xs font-semibold text-orange-400">
              <Sparkles className="h-3.5 w-3.5" />
              Nouvelle Collection 5G & Wi-Fi 7
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Le meilleur du{" "}
              <span className="bg-gradient-to-r from-orange-400 to-amber-500 bg-clip-text text-transparent">
                High-Tech & Télécom
              </span>{" "}
              livré chez vous en 24h.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Smartphones dernière génération, casques à réduction de bruit,
              montres connectées et équipements fibre. Tous nos produits sont
              garantis 2 ans avec paiement sécurisé Stripe.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-400"
              >
                Explorer le catalogue
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/products?category=smartphones"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-zinc-900"
              >
                Voir les Smartphones 5G
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-3 sm:gap-6 border-t border-white/10 pt-8 max-w-lg">
              <div>
                <p className="text-xl sm:text-2xl font-bold text-white">24h</p>
                <p className="text-xs text-zinc-400">Expédition express</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-white">2 ans</p>
                <p className="text-xs text-zinc-400">Garantie constructeur</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-white">4.9/5</p>
                <p className="text-xs text-zinc-400">Satisfaction clients</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/80 p-3 shadow-2xl">
              <img
                src={
                  featuredProducts.find(
                    (p) => p.slug === "iphone-16-pro-titane-256"
                  )?.image_url ||
                  "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=1000&q=80"
                }
                alt="iPhone 16 Pro Titane"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <div className="mt-4 flex items-center justify-between px-2 pb-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
                    Produit Star
                  </p>
                  <p className="text-base font-bold text-white">
                    iPhone 16 Pro Titane 256 Go
                  </p>
                </div>
                <Link
                  href="/products/iphone-16-pro-titane-256"
                  className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition"
                >
                  1 229 € →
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
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Univers
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Parcourir par catégorie
            </h2>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-orange-400 hover:text-orange-300"
          >
            Tout voir →
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 aspect-[4/3] flex flex-col justify-end p-5 transition hover:border-orange-500/50"
            >
              {cat.image_url && (
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="absolute inset-0 h-full w-full object-cover opacity-55 transition duration-500 group-hover:scale-105 group-hover:opacity-70"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/50 to-transparent" />
              <div className="relative z-10">
                <h3 className="text-base font-bold text-white group-hover:text-orange-400 transition">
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

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Sélection VoltTech
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Nos meilleures ventes
            </h2>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-orange-400 hover:text-orange-300"
          >
            Voir tous les produits →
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
        <div className="relative overflow-hidden rounded-3xl border border-orange-500/25 bg-gradient-to-br from-zinc-900 via-zinc-900 to-orange-950/40 p-8 sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                <Wifi className="h-4 w-4" />
                Connectivité Nouvelle Génération
              </div>
              <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                Passez à la vitesse supérieure avec nos packs 5G & Wi-Fi 7
              </h2>
              <p className="mt-3 text-sm text-zinc-300 max-w-xl">
                Livraison express offerte dès 150 € d&apos;achat, retour gratuit
                sous 30 jours et paiement crypté via Stripe Checkout.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link
                href="/products?category=accessoires"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-400"
              >
                <Zap className="h-4 w-4" />
                Accessoires & Fibre
              </Link>
              <Link
                href="/account"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-950/60 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-900"
              >
                <ShieldCheck className="h-4 w-4 text-orange-400" />
                Mon Espace Client
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
