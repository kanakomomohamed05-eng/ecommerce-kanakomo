import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { ProductDetailClient } from "@/components/products/ProductDetailClient";
import { ReviewSection } from "@/components/products/ReviewSection";
import { ProductCard } from "@/components/products/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatPrice } from "@/lib/format";
import {
  SITE_NAME,
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";
import type { ShopProduct, ShopReview } from "@/types/shop";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: productData } = await supabase
    .from("shop_products")
    .select("*, category:shop_categories(name, slug)")
    .eq("slug", slug)
    .maybeSingle();

  if (!productData) {
    return {
      title: "Produit introuvable",
      robots: { index: false, follow: false },
    };
  }

  const product = productData as ShopProduct;
  const priceLabel = formatPrice(product.price_cents, product.currency);
  const title = product.brand
    ? `${product.name} — ${product.brand}`
    : product.name;
  const description = `${product.short_description || product.description.slice(0, 140)} • ${priceLabel}. Livraison rapide 24/48h & paiement sécurisé chez ${SITE_NAME}.`;
  const canonicalPath = `/products/${product.slug}`;
  const ogImages = [
    toAbsoluteUrl(product.image_url),
    ...(product.gallery_urls ?? []).slice(0, 3).map((u) => toAbsoluteUrl(u)),
  ].map((url) => ({
    url,
    alt: product.name,
  }));

  return {
    title,
    description,
    keywords: [
      product.name,
      product.brand,
      product.category?.name ?? "Cosmétiques",
      SITE_NAME,
      "achat en ligne",
      "livraison rapide",
    ].filter(Boolean),
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${priceLabel}`,
      description,
      images: [toAbsoluteUrl(product.image_url)],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: productData } = await supabase
    .from("shop_products")
    .select("*, category:shop_categories(*), variants:shop_product_variants(*)")
    .eq("slug", slug)
    .maybeSingle();

  if (!productData) {
    notFound();
  }

  const product = productData as ShopProduct;
  if (product.variants) {
    product.variants = [...product.variants].sort(
      (a, b) => a.sort_order - b.sort_order
    );
  }

  const [{ data: reviewsData }, { data: relatedData }, { user }] =
    await Promise.all([
      supabase
        .from("shop_reviews")
        .select("*")
        .eq("product_id", product.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("shop_products")
        .select("*")
        .eq("is_active", true)
        .eq("category_id", product.category_id)
        .neq("id", product.id)
        .limit(4),
      getAuthContext(),
    ]);

  const reviews = (reviewsData ?? []) as ShopReview[];
  const related = (relatedData ?? []) as ShopProduct[];

  const breadcrumbItems = [
    { name: "Accueil", url: "/" },
    { name: "Catalogue", url: "/products" },
    ...(product.category
      ? [
          {
            name: product.category.name,
            url: `/products?category=${product.category.slug}`,
          },
        ]
      : []),
    { name: product.name, url: `/products/${product.slug}` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <JsonLd data={buildProductJsonLd(product, reviews)} />
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbItems)} />
      {/* Breadcrumb */}
      <nav className="mb-8 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
        <Link href="/" className="hover:text-white">
          Accueil
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/products" className="hover:text-white">
          Catalogue
        </Link>
        {product.category && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              href={`/products?category=${product.category.slug}`}
              className="hover:text-white"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-zinc-200">{product.name}</span>
      </nav>

      <ProductDetailClient product={product} />

      <ReviewSection
        productId={product.id}
        productSlug={product.slug}
        initialReviews={reviews}
        user={
          user
            ? {
                id: user.id,
                name:
                  user.user_metadata?.full_name ||
                  user.email?.split("@")[0] ||
                  "Client",
              }
            : null
        }
      />

      {related.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-12">
          <h2 className="text-xl font-bold text-white">
            Produits similaires
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
