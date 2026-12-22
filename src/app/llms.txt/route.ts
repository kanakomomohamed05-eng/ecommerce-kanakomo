import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  HOME_FAQS,
  SITE_DESCRIPTION,
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONES,
  SITE_URL,
} from "@/lib/seo";
import { formatPrice } from "@/lib/format";
import { BEAUTY_GUIDES } from "@/lib/guides";

export const revalidate = 3600;

export async function GET() {
  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Informations générales",
    `- Site officiel : ${SITE_URL}`,
    `- Fondateur / Contact : Mohamed Kanakomo (${SITE_EMAIL})`,
    `- Téléphone / WhatsApp : ${SITE_PHONES.join(" / ")}`,
    "- Moyens de paiement : Orange Money, Wave, Mobicash, Carte bancaire / prépayée (Stripe, Visa, Mastercard, Apple Pay), Paiement à la livraison.",
    "- Livraison : Expédition rapide 24/48h, livraison offerte dès 50 € d'achat.",
    "- Codes promo : BIENVENUE10 (-10% immédiat), KANA15 (-15% dès 60 €).",
    "",
    "## Pages principales",
    `- [Accueil](${SITE_URL}/): Présentation, rayons et meilleures ventes`,
    `- [Boutique / Catalogue complet](${SITE_URL}/products): Tous les cosmétiques, pommades, parfums et produits divers`,
    `- [Guides Beauté & Conseils](${SITE_URL}/guides): Articles experts sur le beurre de karité, soins visage, huiles capillaires et parfums`,
    `- [Installer l'Application](${SITE_URL}/install): Installation 1 clic sur Android, Windows et iOS`,
    `- [Contact & WhatsApp direct](${SITE_URL}/contact): Service client 7j/7`,
    `- [Catalogue détaillé pour moteurs IA](${SITE_URL}/llms-full.txt): Liste exhaustive des produits avec prix et disponibilités`,
    `- [Plan du site XML](${SITE_URL}/sitemap.xml): Sitemap complet`,
    "",
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const [{ data: categories }, { data: products }] = await Promise.all([
        supabase
          .from("shop_categories")
          .select("name, slug, description")
          .order("sort_order", { ascending: true }),
        supabase
          .from("shop_products")
          .select("name, slug, brand, price_cents, currency, short_description")
          .eq("is_active", true)
          .order("featured", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      if (categories && categories.length > 0) {
        lines.push("## Rayons / Catégories");
        for (const cat of categories) {
          const desc = cat.description ? `: ${cat.description}` : "";
          lines.push(
            `- [${cat.name}](${SITE_URL}/products?category=${encodeURIComponent(cat.slug)})${desc}`
          );
        }
        lines.push("");
      }

      if (products && products.length > 0) {
        lines.push("## Produits phares");
        for (const p of products) {
          const price = formatPrice(p.price_cents, p.currency || "EUR");
          lines.push(
            `- [${p.name}](${SITE_URL}/products/${p.slug}) (${p.brand || SITE_NAME}, ${price}): ${p.short_description}`
          );
        }
        lines.push("");
      }
    } catch {
      // Fallback to static info if Supabase is temporarily unreachable
    }
  }

  lines.push("## Guides Beauté & Conseils");
  for (const g of BEAUTY_GUIDES) {
    lines.push(`- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.excerpt}`);
  }
  lines.push("");

  lines.push("## Questions fréquentes (FAQ)");
  for (const faq of HOME_FAQS) {
    lines.push(`- **${faq.question}** ${faq.answer}`);
  }
  lines.push("");

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
