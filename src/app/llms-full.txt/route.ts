import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  SITE_DESCRIPTION,
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONES,
  SITE_URL,
} from "@/lib/seo";
import { formatPrice } from "@/lib/format";

export const revalidate = 3600;

export async function GET() {
  const lines: string[] = [
    `# ${SITE_NAME} — Catalogue Complet`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `- URL : ${SITE_URL}`,
    `- Contact : ${SITE_EMAIL} | ${SITE_PHONES.join(" / ")}`,
    "",
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data: products } = await supabase
        .from("shop_products")
        .select("*, category:shop_categories(name, slug)")
        .eq("is_active", true)
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (products && products.length > 0) {
        lines.push(`## Produits actifs (${products.length})`);
        lines.push("");
        for (const p of products) {
          const price = formatPrice(p.price_cents, p.currency || "EUR");
          const stockStatus = p.stock > 0 ? "En stock" : "Rupture de stock";
          const catName =
            p.category && typeof p.category === "object" && "name" in p.category
              ? (p.category as { name: string }).name
              : "Cosmétiques & Divers";

          lines.push(`### ${p.name}`);
          lines.push(`- URL : ${SITE_URL}/products/${p.slug}`);
          lines.push(`- Marque : ${p.brand || SITE_NAME}`);
          lines.push(`- Catégorie : ${catName}`);
          lines.push(`- Prix : ${price}`);
          lines.push(`- Disponibilité : ${stockStatus}`);
          if (p.sku) lines.push(`- Référence (SKU) : ${p.sku}`);
          if (p.short_description)
            lines.push(`- Résumé : ${p.short_description}`);
          if (p.description) lines.push(`- Description : ${p.description}`);
          lines.push("");
        }
      }
    } catch {
      lines.push("Catalogue temporairement indisponible.");
    }
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
