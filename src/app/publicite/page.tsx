import type { Metadata } from "next";
import { PublicitePageClient } from "@/components/ads/PublicitePageClient";
import { SITE_NAME } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Publicité Officielle & Démonstration Vidéo Complète (20 Morceaux)",
  description:
    "Regardez la publicité officielle complète Luxe Beauté Kanakomo en vidéo HD et découvrez nos 20 épisodes beauté (01:20 chacun) : pommades karité, soins visage, huiles cheveux et parfums orientaux.",
  alternates: {
    canonical: "/publicite",
  },
  openGraph: {
    title: `Publicité Officielle Complète | ${SITE_NAME}`,
    description:
      "Démonstration vidéo complète Luxe Beauté Kanakomo (20 morceaux × 01:20) : soins naturels, paiement FCFA/€/$ et livraison rapide.",
    url: "/publicite",
  },
};

export default function PublicitePage() {
  return <PublicitePageClient />;
}
