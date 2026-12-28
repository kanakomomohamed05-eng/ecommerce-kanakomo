export type PromoCategory =
  | "all"
  | "pommades"
  | "visage"
  | "cheveux"
  | "parfums"
  | "services";

export interface PromoEpisode {
  num: number;
  title: string;
  tag: string;
  category: Exclude<PromoCategory, "all">;
  duration: string;
  priceCents: number | null;
  priceLabel: string;
  summary: string;
  highlight: string;
  imageUrl: string;
  href: string;
  ctaLabel: string;
}

export const OFFICIAL_MASTER_AD = {
  title: "Publicité Officielle Complète — Luxe Beauté Kanakomo",
  subtitle:
    "Découvrez nos 30+ pommades au beurre de karité pur, soins visage Vitamine C, huiles capillaires ricin noir, parfums orientaux Ambre & Oud, paiement FCFA/€/$ (Orange Money, Wave, Mobicash, Carte & Livraison) et livraison rapide 24/48h.",
  badge: "PUBLICITÉ COMPLÈTE • 01:20 HD",
  videoUrl: "/videos/pub-luxe-beaute-complete.mp4",
  posterUrl: "/videos/pub-luxe-beaute-poster.jpg",
  guideVideoUrl: "/videos/promo-complete-whatsapp-9x16.mp4",
  promoCode: "BIENVENUE10",
  promoDiscount: "-10%",
  secondaryCode: "KANA15",
};

export const PROMO_CATEGORIES: { id: PromoCategory; label: string }[] = [
  { id: "all", label: "Tout (20)" },
  { id: "pommades", label: "Pommades & Corps" },
  { id: "visage", label: "Visage" },
  { id: "cheveux", label: "Cheveux" },
  { id: "parfums", label: "Parfums & Bien-être" },
  { id: "services", label: "Paiement & App" },
];

export const PROMO_EPISODES: PromoEpisode[] = [
  {
    num: 1,
    title: "L'Univers Luxe Beauté Kanakomo",
    tag: "MAISON OFFICIELLE",
    category: "services",
    duration: "01:20",
    priceCents: 790,
    priceLabel: "Dès 7,90 €",
    summary:
      "Bienvenue dans notre maison de cosmétiques naturels, pommades au karité et produits divers haut de gamme.",
    highlight: "5 Rayons • 4,9/5 ★ Clients Satisfaits",
    imageUrl:
      "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=80",
    href: "/products",
    ctaLabel: "Explorer la boutique",
  },
  {
    num: 2,
    title: "Pommade Royale au Beurre de Karité Pur",
    tag: "BEST-SELLER N°1",
    category: "pommades",
    duration: "01:20",
    priceCents: 1890,
    priceLabel: "18,90 €",
    summary:
      "Hydratation profonde 24h, texture fondante sans effet gras pour peau douce et lumineuse.",
    highlight: "Riche en Vitamines A, D, E & F",
    imageUrl:
      "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=80",
    href: "/products/pommade-royale-karite-pur",
    ctaLabel: "Voir la Pommade Royale",
  },
  {
    num: 3,
    title: "Baumes Cacao, Argan & Mangue Fouettée",
    tag: "POMMADES & BAUMES",
    category: "pommades",
    duration: "01:20",
    priceCents: 1990,
    priceLabel: "Dès 19,90 €",
    summary:
      "Baume Réparateur Cacao & Argan, Beurre de Mangue Fouetté et Karité & Miel d'Acacia.",
    highlight: "Réparation Intense Corps & Lèvres",
    imageUrl:
      "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
    href: "/products?category=pommades-baumes",
    ctaLabel: "Voir les Baumes",
  },
  {
    num: 4,
    title: "Sérum Vitamine C & Routine Visage Éclat",
    tag: "SOINS VISAGE",
    category: "visage",
    duration: "01:20",
    priceCents: 3490,
    priceLabel: "34,90 €",
    summary:
      "Sérum Vitamine C & Acide Hyaluronique, Eau Micellaire Fleur de Rose et Masque Argile Blanche.",
    highlight: "Teint Lumineux & Anti-Taches",
    imageUrl:
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
    href: "/products/serum-eclat-vitamine-c-hyaluronique",
    ctaLabel: "Voir le Sérum Éclat",
  },
  {
    num: 5,
    title: "Crème Solaire Invisible SPF50+",
    tag: "ZÉRO TRACE BLANCHE",
    category: "visage",
    duration: "01:20",
    priceCents: 2290,
    priceLabel: "22,90 €",
    summary:
      "Haute protection UVA/UVB transparente pensée pour les peaux mates, métissées et noires.",
    highlight: "Fini Soyeux • Anti-Taches Brunes",
    imageUrl:
      "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=800&q=80",
    href: "/products/creme-solaire-invisible-spf50",
    ctaLabel: "Voir le SPF50+",
  },
  {
    num: 6,
    title: "Huile Ricin Noir & Romarin — Pousse Cheveux",
    tag: "CHEVEUX & HUILES",
    category: "cheveux",
    duration: "01:20",
    priceCents: 1690,
    priceLabel: "16,90 €",
    summary:
      "Stimule la pousse, fortifie les racines et densifie la chevelure avec le Shampoing Hibiscus.",
    highlight: "100% Huiles Végétales Pures",
    imageUrl:
      "https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=800&q=80",
    href: "/products/huile-capillaire-ricin-romarin",
    ctaLabel: "Voir l'Huile Ricin",
  },
  {
    num: 7,
    title: "Masque Avocat & Coco + Sérum Pointes",
    tag: "RÉPARATION CAPILLAIRE",
    category: "cheveux",
    duration: "01:20",
    priceCents: 2090,
    priceLabel: "20,90 €",
    summary:
      "Cure nutritive profonde pour cheveux secs ou cassants + Sérum Pointes Argan & Soie.",
    highlight: "Démêlage Facile & Brillance Miroir",
    imageUrl:
      "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80",
    href: "/products/masque-capillaire-avocat-coco",
    ctaLabel: "Voir le Masque",
  },
  {
    num: 8,
    title: "Parfums Ambre & Oud Royal • Vanille Noire",
    tag: "HAUTE PARFUMERIE",
    category: "parfums",
    duration: "01:20",
    priceCents: 5490,
    priceLabel: "Dès 54,90 €",
    summary:
      "Eaux et Extraits de parfum orientaux longue tenue 24h au sillage prestigieux.",
    highlight: "Livraison Offerte Incluse !",
    imageUrl:
      "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80",
    href: "/products/eau-de-parfum-ambre-oud-royal",
    ctaLabel: "Voir les Parfums",
  },
  {
    num: 9,
    title: "Musc Tahara Blanc & Huile Pailletée Or",
    tag: "ÉCLAT & GLAMOUR",
    category: "parfums",
    duration: "01:20",
    priceCents: 1190,
    priceLabel: "Dès 11,90 €",
    summary:
      "Fraîcheur coton du Musc Tahara roll-on et éclat doré satiné de l'Huile Sèche Pailletée Or.",
    highlight: "Tenue Longue Durée • Zéro Gras",
    imageUrl:
      "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80",
    href: "/products/musc-tahara-blanc-pur",
    ctaLabel: "Voir Musc & Huile Or",
  },
  {
    num: 10,
    title: "Rituel Hammam : Savon Noir, Curcuma & Gommage",
    tag: "PEAU NEUVE",
    category: "pommades",
    duration: "01:20",
    priceCents: 990,
    priceLabel: "Dès 9,90 €",
    summary:
      "Savon Noir Africain & Gant Kessa, Savon Curcuma & Miel et Gommage Sucre Roux & Café.",
    highlight: "Spa Naturel à la Maison",
    imageUrl:
      "https://images.unsplash.com/photo-1600857062241-98e5dba7f214?auto=format&fit=crop&w=800&q=80",
    href: "/products/savon-noir-artisanal-gant-kessa",
    ctaLabel: "Voir le Rituel",
  },
  {
    num: 11,
    title: "Crème Carotte & Papaye • Lait Amande & Miel",
    tag: "SOINS CORPS",
    category: "pommades",
    duration: "01:20",
    priceCents: 1690,
    priceLabel: "Dès 16,90 €",
    summary:
      "Crème Corps Éclat 400 ml, Lait Corporel Amande & Miel et Crème Mains & Pieds Réparatrice.",
    highlight: "Peau Satinée de la Tête aux Pieds",
    imageUrl:
      "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
    href: "/products/creme-corps-carotte-papaye",
    ctaLabel: "Voir les Soins Corps",
  },
  {
    num: 12,
    title: "Pack Découverte Famille & Trousse Miroir LED",
    tag: "COFFRETS CADEAUX",
    category: "parfums",
    duration: "01:20",
    priceCents: 2990,
    priceLabel: "Dès 29,90 €",
    summary:
      "5 soins essentiels en coffret avantageux et Trousse Velours Luxe avec Miroir LED intégré.",
    highlight: "Idée Cadeau Prestige • -10%",
    imageUrl:
      "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=800&q=80",
    href: "/products/pack-decouverte-famille-5-soins",
    ctaLabel: "Voir le Pack Famille",
  },
  {
    num: 13,
    title: "Thiouraye Artisanal, Soin Homme & Bien-Être",
    tag: "DIVERS & MAISON",
    category: "parfums",
    duration: "01:20",
    priceCents: 1090,
    priceLabel: "Dès 10,90 €",
    summary:
      "Encens Thiouraye & Brûleur Céramique, Huile Barbe Cèdre & Argan et Déodorant Pierre d'Alun.",
    highlight: "Maison, Homme & Fraîcheur 24h",
    imageUrl:
      "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80",
    href: "/products?category=divers-bien-etre",
    ctaLabel: "Voir Divers & Bien-être",
  },
  {
    num: 14,
    title: "Multi-Devises FCFA, €, $ & Codes Promo",
    tag: "SHOPPING INTELLIGENT",
    category: "services",
    duration: "01:20",
    priceCents: null,
    priceLabel: "FCFA • EUR € • USD $",
    summary:
      "Conversion instantanée des prix selon votre pays et codes promo BIENVENUE10 (-10%) & KANA15.",
    highlight: "Afrique, Europe & Diaspora",
    imageUrl: "/playstore-feature-1024x500.png",
    href: "/products",
    ctaLabel: "Tester en Boutique",
  },
  {
    num: 15,
    title: "Paiement Sécurisé : Mobile Money, Carte & COD",
    tag: "100% FIABLE",
    category: "services",
    duration: "01:20",
    priceCents: null,
    priceLabel: "Orange Money • Wave • Carte",
    summary:
      "Réglez en toute confiance par Orange Money, Wave, Mobicash, Visa/Mastercard ou à la livraison.",
    highlight: "Paiement à la Livraison Disponible",
    imageUrl: "/promo-kanakomo-poster.jpg",
    href: "/products",
    ctaLabel: "Commander en Confiance",
  },
  {
    num: 16,
    title: "Livraison Express 24/48h, Suivi & Facture",
    tag: "EXPÉDITION RAPIDE",
    category: "services",
    duration: "01:20",
    priceCents: null,
    priceLabel: "Offerte dès 50 €",
    summary:
      "Colis protégé, livraison rapide 24/48h, suivi en temps réel et facture officielle dans Mon Compte.",
    highlight: "Gratuite dès 32 800 FCFA (50 €)",
    imageUrl:
      "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=800&q=80",
    href: "/account",
    ctaLabel: "Suivre mes commandes",
  },
  {
    num: 17,
    title: "WhatsApp Direct 7j/7 & Conseils Beauté",
    tag: "ASSISTANCE DIRECTE",
    category: "services",
    duration: "01:20",
    priceCents: null,
    priceLabel: "Conseil Gratuit 7j/7",
    summary:
      "Discutez directement avec notre équipe pour choisir le soin idéal pour votre peau ou vos cheveux.",
    highlight: "Réponse Rapide & Humaine",
    imageUrl: "/playstore-feature-1024x500.png",
    href: "/chat",
    ctaLabel: "Ouvrir le Chat WhatsApp",
  },
  {
    num: 18,
    title: "Application Mobile Android, iOS, Windows & Mac",
    tag: "APPLICATION OFFICIELLE",
    category: "services",
    duration: "01:20",
    priceCents: null,
    priceLabel: "100% Gratuite",
    summary:
      "Installez Luxe Beauté Kanakomo sur votre écran d'accueil et recevez nos offres VIP en direct.",
    highlight: "Installation en 1 Clic sur /install",
    imageUrl: "/icon-pommade.png",
    href: "/install",
    ctaLabel: "Installer l'App",
  },
  {
    num: 19,
    title: "Guides Beauté Gratuits & Avis Clients 4,9/5",
    tag: "EXPERTISE BEAUTÉ",
    category: "visage",
    duration: "01:20",
    priceCents: null,
    priceLabel: "4,9 / 5 ★ Vérifiés",
    summary:
      "Nos routines naturelles gratuites (karité, vitamine C, ricin noir) approuvées par nos clients.",
    highlight: "Conseils d'Experts Naturels",
    imageUrl:
      "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80",
    href: "/guides",
    ctaLabel: "Lire les Guides",
  },
  {
    num: 20,
    title: "Grand Final Luxe Beauté Kanakomo — Offre VIP",
    tag: "GRAND FINAL 20/20",
    category: "services",
    duration: "01:20",
    priceCents: null,
    priceLabel: "-10% BIENVENUE10",
    summary:
      "Récapitulatif complet de nos 5 rayons, livraison offerte dès 50 € et offre VIP immédiate.",
    highlight: "Révélez Votre Éclat Royal Aujourd'hui",
    imageUrl: "/playstore-feature-1024x500.png",
    href: "/products",
    ctaLabel: "Profiter de l'Offre VIP",
  },
];
