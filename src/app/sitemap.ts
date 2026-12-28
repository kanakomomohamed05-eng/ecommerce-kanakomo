import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SITE_URL, toAbsoluteUrl } from "@/lib/seo";
import { BEAUTY_GUIDES } from "@/lib/guides";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
      images: [`${SITE_URL}/luxebeaute.webp`],
    },
    {
      url: `${SITE_URL}/products`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/guides`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...BEAUTY_GUIDES.map((g) => ({
      url: `${SITE_URL}/guides/${g.slug}`,
      lastModified: new Date(g.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/install`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/publicite`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/llms.txt`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/llms-full.txt`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/legal/cgv`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/legal/mentions-legales`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/legal/confidentialite`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return staticRoutes;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const [{ data: categories }, { data: products }] = await Promise.all([
      supabase
        .from("shop_categories")
        .select("slug, image_url, created_at")
        .order("sort_order", { ascending: true }),
      supabase
        .from("shop_products")
        .select("slug, image_url, gallery_urls, updated_at")
        .eq("is_active", true),
    ]);

    const categoryRoutes: MetadataRoute.Sitemap = (categories ?? []).map(
      (cat) => ({
        url: `${SITE_URL}/products?category=${encodeURIComponent(cat.slug)}`,
        lastModified: cat.created_at ? new Date(cat.created_at) : now,
        changeFrequency: "weekly",
        priority: 0.85,
        ...(cat.image_url ? { images: [toAbsoluteUrl(cat.image_url)] } : {}),
      })
    );

    const productRoutes: MetadataRoute.Sitemap = (products ?? []).map((p) => {
      const imgs = [
        p.image_url ? toAbsoluteUrl(p.image_url) : null,
        ...((p.gallery_urls as string[] | null) ?? []).map((u) =>
          toAbsoluteUrl(u)
        ),
      ].filter((v): v is string => Boolean(v));

      return {
        url: `${SITE_URL}/products/${p.slug}`,
        lastModified: p.updated_at ? new Date(p.updated_at) : now,
        changeFrequency: "weekly",
        priority: 0.8,
        ...(imgs.length > 0 ? { images: Array.from(new Set(imgs)) } : {}),
      };
    });

    return [...staticRoutes, ...categoryRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
