import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { BEAUTY_GUIDES } from "@/lib/guides";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_NAME, SITE_URL, buildBreadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Guides Beauté, Karité & Conseils Cosmétiques",
  description:
    "Conseils beauté, routines soins visage, bienfaits de la pommade au beurre de karité pur, huiles capillaires et parfums orientaux par Kanakomo Beauté.",
  alternates: {
    canonical: "/guides",
  },
  openGraph: {
    title: `Guides Beauté & Conseils Cosmétiques | ${SITE_NAME}`,
    description:
      "Tous nos conseils experts sur le beurre de karité pur, les soins visage éclat, les huiles capillaires et les parfums orientaux.",
    url: `${SITE_URL}/guides`,
  },
};

export default function GuidesPage() {
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Guides Beauté — ${SITE_NAME}`,
    url: `${SITE_URL}/guides`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: BEAUTY_GUIDES.map((g, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${SITE_URL}/guides/${g.slug}`,
        name: g.title,
      })),
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={collectionJsonLd} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", url: "/" },
          { name: "Guides Beauté", url: "/guides" },
        ])}
      />

      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
          <BookOpen className="h-3.5 w-3.5" />
          Conseils & Rituels Naturels
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Guides Beauté Kanakomo
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
          Nos conseils pratiques pour tirer le meilleur de vos pommades au
          beurre de karité, sérums visage, huiles capillaires et parfums
          orientaux.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {BEAUTY_GUIDES.map((guide) => (
          <article
            key={guide.slug}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-zinc-900/60 p-6 transition hover:border-amber-500/40"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                <span className="rounded-full bg-amber-500/15 px-3 py-1 font-semibold text-amber-300">
                  {guide.categoryLabel}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {guide.readingMinutes} min de lecture
                </span>
              </div>
              <h2 className="mt-4 text-xl font-bold text-white">
                <Link
                  href={`/guides/${guide.slug}`}
                  className="hover:text-amber-300 transition"
                >
                  {guide.title}
                </Link>
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                {guide.excerpt}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
              <Link
                href={`/guides/${guide.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 hover:text-amber-300"
              >
                Lire le guide
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={`/products?category=${guide.categorySlug}`}
                className="text-xs text-zinc-400 hover:text-white"
              >
                Voir les produits →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
