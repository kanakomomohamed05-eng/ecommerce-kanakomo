import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { BEAUTY_GUIDES, getGuideBySlug } from "@/lib/guides";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  buildBreadcrumbJsonLd,
} from "@/lib/seo";

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return BEAUTY_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) {
    return { title: "Guide introuvable", robots: { index: false, follow: false } };
  }

  return {
    title: guide.title,
    description: guide.excerpt,
    keywords: guide.keywords,
    alternates: {
      canonical: `/guides/${guide.slug}`,
    },
    openGraph: {
      type: "article",
      locale: "fr_FR",
      url: `${SITE_URL}/guides/${guide.slug}`,
      siteName: SITE_NAME,
      title: `${guide.title} | ${SITE_NAME}`,
      description: guide.excerpt,
      publishedTime: guide.publishedAt,
      images: [{ url: DEFAULT_OG_IMAGE, alt: guide.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: guide.excerpt,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function GuideDetailPage({ params }: GuidePageProps) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const otherGuides = BEAUTY_GUIDES.filter((g) => g.slug !== guide.slug).slice(
    0,
    2
  );

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.excerpt,
    image: DEFAULT_OG_IMAGE,
    datePublished: guide.publishedAt,
    dateModified: guide.publishedAt,
    inLanguage: "fr-FR",
    author: {
      "@type": "Person",
      name: "Mohamed Kanakomo",
    },
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
    mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <JsonLd data={articleJsonLd} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", url: "/" },
          { name: "Guides Beauté", url: "/guides" },
          { name: guide.title, url: `/guides/${guide.slug}` },
        ])}
      />

      <Link
        href="/guides"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Tous les guides beauté
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
        <span className="rounded-full bg-amber-500/15 px-3 py-1 font-semibold text-amber-300">
          {guide.categoryLabel}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {guide.readingMinutes} min de lecture
        </span>
      </div>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
        {guide.title}
      </h1>
      <p className="mt-4 text-base leading-relaxed text-zinc-300">
        {guide.excerpt}
      </p>

      <div className="mt-10 space-y-8 border-t border-white/10 pt-8">
        {guide.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-bold text-white">{section.heading}</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
              {section.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            Sélection Kanakomo Beauté
          </p>
          <p className="mt-1 text-base font-bold text-white">
            Découvrir le rayon {guide.categoryLabel}
          </p>
          <p className="mt-1 text-xs text-zinc-300">
            Livraison rapide 24/48h • Code BIENVENUE10 (-10%)
          </p>
        </div>
        <Link
          href={`/products?category=${guide.categorySlug}`}
          className="mt-4 sm:mt-0 inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 text-sm font-semibold text-white hover:brightness-110"
        >
          Voir les produits
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {otherGuides.length > 0 && (
        <div className="mt-12 border-t border-white/10 pt-8">
          <h2 className="text-lg font-bold text-white">Autres guides beauté</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {otherGuides.map((g) => (
              <Link
                key={g.slug}
                href={`/guides/${g.slug}`}
                className="rounded-xl border border-white/10 bg-zinc-900/60 p-4 transition hover:border-amber-500/40"
              >
                <p className="text-xs font-semibold text-amber-400">
                  {g.categoryLabel}
                </p>
                <p className="mt-1 text-sm font-bold text-white">{g.title}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
