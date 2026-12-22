export interface BeautyGuide {
  slug: string;
  title: string;
  excerpt: string;
  categoryLabel: string;
  categorySlug: string;
  readingMinutes: number;
  publishedAt: string;
  keywords: string[];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
}

export const BEAUTY_GUIDES: BeautyGuide[] = [
  {
    slug: "bienfaits-pommade-beurre-de-karite-pur",
    title:
      "Les bienfaits de la pommade au beurre de karité pur pour la peau et les cheveux",
    excerpt:
      "Découvrez pourquoi le beurre de karité pur est l'allié incontournable pour hydrater, réparer la peau sèche et nourrir intensément les cheveux au quotidien.",
    categoryLabel: "Pommades & Baumes",
    categorySlug: "pommades-baumes",
    readingMinutes: 4,
    publishedAt: "2026-12-20",
    keywords: [
      "pommade beurre de karité pur",
      "baume karité naturel",
      "hydratation peau sèche",
      "beurre de karité Mali",
      "Kanakomo Beauté",
    ],
    sections: [
      {
        heading: "Pourquoi choisir une pommade au beurre de karité pur ?",
        paragraphs: [
          "Riche en vitamines A, D, E et F ainsi qu'en acides gras essentiels, le beurre de karité pur d'Afrique de l'Ouest offre une nutrition profonde que peu de crèmes industrielles égalent. Il crée une barrière protectrice naturelle contre la sécheresse, le vent et les agressions extérieures.",
          "Chez Kanakomo Beauté, nos pommades et baumes réparateurs sont sélectionnés pour leur texture fondante et leur authenticité, afin de convenir à toute la famille.",
        ],
      },
      {
        heading: "Comment appliquer sa pommade au quotidien ?",
        paragraphs: [
          "Prélevez une noisette de pommade au creux de la main et chauffez-la quelques secondes entre vos paumes. Appliquez ensuite par mouvements circulaires sur une peau légèrement humide, idéalement juste après la douche, pour sceller l'hydratation.",
          "Sur les zones très sèches (coudes, genoux, talons, lèvres), appliquez une couche un peu plus généreuse le soir avant le coucher pour un effet réparateur dès le matin.",
        ],
      },
      {
        heading: "Un soin multi-usages pour les cheveux et le cuir chevelu",
        paragraphs: [
          "En bain d'huile ou en soin scellant sur les pointes, la pommade au karité aide à limiter la casse, adoucit la fibre capillaire et redonne souplesse et brillance aux cheveux crépus, bouclés ou fragilisés.",
        ],
      },
    ],
  },
  {
    slug: "routine-soin-visage-eclat-naturel",
    title:
      "Routine soin visage éclat : 4 étapes simples pour une peau lumineuse",
    excerpt:
      "Nettoyage doux, sérum éclat, hydratation ciblée et protection : adoptez une routine visage efficace avec des soins cosmétiques adaptés à votre peau.",
    categoryLabel: "Soins Visage & Sérums",
    categorySlug: "soins-visage",
    readingMinutes: 4,
    publishedAt: "2026-12-21",
    keywords: [
      "routine soin visage",
      "sérum éclat visage",
      "soin naturel peau lumineuse",
      "cosmétiques visage",
      "Kanakomo Beauté",
    ],
    sections: [
      {
        heading: "1. Nettoyer sans agresser",
        paragraphs: [
          "Une belle peau commence toujours par un nettoyage doux matin et soir. Évitez les nettoyants trop décapants qui fragilisent le film hydrolipidique : privilégiez un savon doux ou un nettoyant purifiant qui élimine l'excès de sébum et les impuretés en respectant l'équilibre cutané.",
        ],
      },
      {
        heading: "2. Booster l'éclat avec un sérum ciblé",
        paragraphs: [
          "Appliquez 3 à 4 gouttes de sérum sur peau propre avant votre crème. Les sérums concentrés en actifs hydratants et unifiants pénètrent rapidement et ravivent l'éclat du teint jour après jour.",
        ],
      },
      {
        heading: "3. Hydrater et nourrir selon la saison",
        paragraphs: [
          "Terminez par une crème hydratante ou un baume léger pour maintenir la souplesse de l'épiderme toute la journée. La régularité reste le secret numéro un d'un teint net et rayonnant.",
        ],
      },
    ],
  },
  {
    slug: "huiles-capillaires-pousse-cheveux-afro",
    title:
      "Huiles capillaires naturelles : le guide complet pour nourrir et fortifier vos cheveux",
    excerpt:
      "Bain d'huile, massage du cuir chevelu et scellage de l'hydratation : découvrez comment utiliser nos huiles capillaires pour des cheveux plus forts et brillants.",
    categoryLabel: "Cheveux & Huiles",
    categorySlug: "cheveux-huiles",
    readingMinutes: 3,
    publishedAt: "2026-12-21",
    keywords: [
      "huiles capillaires naturelles",
      "soins cheveux afro",
      "pousse des cheveux",
      "bain d'huile capillaire",
      "Kanakomo Beauté",
    ],
    sections: [
      {
        heading: "Le bain d'huile avant-shampoing",
        paragraphs: [
          "Une fois par semaine, appliquez votre huile capillaire des racines jusqu'aux pointes et laissez poser 30 à 45 minutes sous une serviette tiède avant votre shampoing. Ce rituel protège la fibre capillaire du dessèchement et facilite grandement le démêlage.",
        ],
      },
      {
        heading: "Stimuler le cuir chevelu par le massage",
        paragraphs: [
          "Massez doucement votre cuir chevelu du bout des doigts pendant 3 à 5 minutes avec quelques gouttes d'huile nourrissante. Ce geste active la microcirculation et favorise des cheveux plus vigoureux.",
        ],
      },
      {
        heading: "Sceller l'hydratation au quotidien",
        paragraphs: [
          "L'huile ne remplace pas l'eau : vaporisez d'abord légèrement vos longueurs ou appliquez votre lait capillaire, puis scellez avec une petite quantité d'huile ou de pommade au karité pour garder des cheveux souples et brillants plus longtemps.",
        ],
      },
    ],
  },
  {
    slug: "parfums-orientaux-savon-noir-rituel-beaute",
    title:
      "Parfums orientaux & savon noir : les secrets d'un rituel bien-être authentique",
    excerpt:
      "Comment associer le savon noir purifiant, les soins nourrissants et les parfums orientaux longue tenue pour un rituel beauté raffiné.",
    categoryLabel: "Parfums & Divers",
    categorySlug: "parfums-brumes",
    readingMinutes: 3,
    publishedAt: "2026-12-22",
    keywords: [
      "parfums orientaux",
      "savon noir africain",
      "brumes corporelles",
      "rituel bien-être",
      "Kanakomo Beauté",
    ],
    sections: [
      {
        heading: "Le savon noir : la base d'une peau douce et purifiée",
        paragraphs: [
          "Utilisé depuis des générations, le savon noir nettoie en profondeur et prépare la peau à recevoir ses soins hydratants. Après le rinçage, la peau est nette, douce et prête à absorber parfaitement votre pommade ou huile corporelle.",
        ],
      },
      {
        heading: "Faire tenir son parfum oriental toute la journée",
        paragraphs: [
          "Astuce incontournable : hydratez toujours votre peau (avec une pommade neutre ou une crème) avant de vaporiser votre parfum oriental ou votre brume corporelle. Sur une peau bien hydratée, les notes ambrées, boisées et musquées tiennent nettement plus longtemps.",
          "Privilégiez les points de pulsation (poignets, creux du cou, derrière les oreilles) sans frotter les poignets afin de préserver toutes les notes olfactives.",
        ],
      },
    ],
  },
];

export function getGuideBySlug(slug: string): BeautyGuide | undefined {
  return BEAUTY_GUIDES.find((g) => g.slug === slug);
}
