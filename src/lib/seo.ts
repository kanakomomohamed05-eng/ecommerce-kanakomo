import type { ShopProduct, ShopReview } from "@/types/shop";

const CANONICAL_DOMAIN = "https://www.luxebeaute-diverscosmetique-kanakomo.com";
const configuredUrl = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");

export const SITE_URL =
  configuredUrl && !/\.(vercel|netlify)\.app$/i.test(configuredUrl)
    ? configuredUrl
    : CANONICAL_DOMAIN;

export const SITE_NAME = "Kanakomo Beauté";
export const SITE_LEGAL_NAME = "Kanakomo Beauté & Divers";
export const SITE_TAGLINE = "Cosmétiques, Pommades & Produits Divers";
export const SITE_DESCRIPTION =
  "Boutique en ligne Kanakomo Beauté : pommades au beurre de karité pur, soins visage & cheveux, sérums éclat, parfums orientaux, savons noirs et produits divers. Livraison rapide 24/48h & paiement sécurisé (Orange Money, Wave, Mobicash, Carte Bancaire, Paiement à la livraison).";

export const SITE_EMAIL = "kanakomomohamed05@gmail.com";
export const SITE_PHONES = ["+223 64 27 29 18", "+223 70 55 37 66"] as const;
export const DEFAULT_OG_IMAGE = `${SITE_URL}/luxebeaute.webp`;

export const SITE_KEYWORDS = [
  "Kanakomo Beauté",
  "Luxe Beauté Kanakomo",
  "cosmétiques naturels",
  "pommade beurre de karité pur",
  "baume réparateur karité",
  "soins visage naturels",
  "sérum éclat visage",
  "huiles capillaires naturelles",
  "soins cheveux afro",
  "parfums orientaux",
  "brumes corporelles",
  "savon noir africain",
  "produits de beauté Mali",
  "boutique cosmétique Bamako",
  "cosmétiques Afrique de l'Ouest",
  "boutique beauté en ligne France",
  "paiement Orange Money",
  "paiement Wave",
  "paiement Mobicash",
  "paiement à la livraison cosmétiques",
  "produits divers bien-être",
];

export const HOME_FAQS = [
  {
    question: "Quels produits propose la boutique Kanakomo Beauté ?",
    answer:
      "Kanakomo Beauté propose des pommades au beurre de karité pur, baumes réparateurs, soins visage et sérums éclat, huiles capillaires, parfums orientaux, savons noirs authentiques ainsi que des coffrets et produits divers de bien-être.",
  },
  {
    question: "Quels sont les moyens de paiement acceptés ?",
    answer:
      "Vous pouvez régler vos commandes par Orange Money, Wave, Mobicash, carte bancaire ou prépayée (Visa, Mastercard, Apple Pay via Stripe) ou par paiement à la livraison.",
  },
  {
    question: "Quels sont les délais et frais de livraison ?",
    answer:
      "Les commandes sont préparées et expédiées rapidement sous 24 à 48 heures avec suivi en temps réel. La livraison est offerte dès 50 € d'achat.",
  },
  {
    question: "Existe-t-il des codes promotionnels de bienvenue ?",
    answer:
      "Oui ! Utilisez le code BIENVENUE10 pour profiter de -10% immédiat sur votre commande, ou KANA15 pour bénéficier de -15% dès 60 € d'achat.",
  },
  {
    question: "Comment contacter Mohamed Kanakomo ou le service client ?",
    answer:
      "Vous pouvez nous joindre 7j/7 par téléphone ou WhatsApp au +223 64 27 29 18 ou +223 70 55 37 66, par email à kanakomomohamed05@gmail.com, ou directement via la messagerie intégrée du site.",
  },
] as const;

export function toAbsoluteUrl(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    legalName: SITE_LEGAL_NAME,
    alternateName: ["Luxe Beauté Kanakomo", "Kanakomo Beauté & Divers"],
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/icon-pommade.png`,
      width: 512,
      height: 512,
    },
    image: DEFAULT_OG_IMAGE,
    description: SITE_DESCRIPTION,
    email: SITE_EMAIL,
    telephone: SITE_PHONES[0],
    founder: {
      "@type": "Person",
      name: "Mohamed Kanakomo",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: "+22364272918",
        contactType: "customer service",
        email: SITE_EMAIL,
        availableLanguage: ["French"],
        areaServed: ["ML", "FR", "SN", "CI", "BF", "GN", "BE", "CH", "CA"],
      },
      {
        "@type": "ContactPoint",
        telephone: "+22370553766",
        contactType: "sales",
        email: SITE_EMAIL,
        availableLanguage: ["French"],
      },
    ],
    paymentAccepted: [
      "Cash",
      "Credit Card",
      "Debit Card",
      "Orange Money",
      "Wave",
      "Mobicash",
      "Apple Pay",
    ],
    currenciesAccepted: "EUR, XOF, USD",
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: ["FR", "ML"],
      returnPolicyCategory:
        "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 30,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/FreeReturn",
    },
  };
}

export function buildWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    inLanguage: "fr-FR",
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/products?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; url: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.url),
    })),
  };
}

export function buildItemListJsonLd(name: string, products: ShopProduct[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE_URL}/products/${product.slug}`,
      name: product.name,
      image: toAbsoluteUrl(product.image_url),
    })),
  };
}

export function buildFaqJsonLd(
  faqs: ReadonlyArray<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildProductJsonLd(
  product: ShopProduct,
  reviews: ShopReview[] = []
) {
  const currency = (product.currency || "EUR").toUpperCase();
  const productUrl = `${SITE_URL}/products/${product.slug}`;
  const images = [
    toAbsoluteUrl(product.image_url),
    ...(product.gallery_urls ?? []).map((u) => toAbsoluteUrl(u)),
  ].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i);

  const variants = product.variants ?? [];
  const hasVariants = variants.length > 0;
  const priceValidUntil = new Date(
    Date.now() + 1000 * 60 * 60 * 24 * 180
  )
    .toISOString()
    .split("T")[0];

  const baseShipping = {
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      value: product.price_cents >= 5000 ? "0.00" : "4.90",
      currency,
    },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: {
        "@type": "QuantitativeValue",
        minValue: 0,
        maxValue: 1,
        unitCode: "DAY",
      },
      transitTime: {
        "@type": "QuantitativeValue",
        minValue: 1,
        maxValue: 2,
        unitCode: "DAY",
      },
    },
  };

  const offer = hasVariants
    ? {
        "@type": "AggregateOffer",
        url: productUrl,
        priceCurrency: currency,
        lowPrice: (
          Math.min(...variants.map((v) => v.price_cents)) / 100
        ).toFixed(2),
        highPrice: (
          Math.max(...variants.map((v) => v.price_cents)) / 100
        ).toFixed(2),
        offerCount: variants.length,
        availability: variants.some((v) => v.stock > 0)
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        offers: variants.map((v) => ({
          "@type": "Offer",
          name: `${product.name} — ${v.label}`,
          sku: v.sku || product.sku,
          url: productUrl,
          priceCurrency: currency,
          price: (v.price_cents / 100).toFixed(2),
          priceValidUntil,
          availability:
            v.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${SITE_URL}/#organization` },
        })),
      }
    : {
        "@type": "Offer",
        url: productUrl,
        priceCurrency: currency,
        price: (product.price_cents / 100).toFixed(2),
        priceValidUntil,
        availability:
          product.stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@id": `${SITE_URL}/#organization` },
        shippingDetails: baseShipping,
      };

  const reviewCount = reviews.length || product.rating_count || 0;
  const ratingValue =
    reviews.length > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(1)
        )
      : product.rating_avg;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.name,
    description: product.short_description || product.description,
    image: images,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: product.brand || SITE_NAME,
    },
    ...(product.category?.name ? { category: product.category.name } : {}),
    offers: offer,
    ...(reviewCount > 0 && ratingValue > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue,
            reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(reviews.length > 0
      ? {
          review: reviews.slice(0, 10).map((r) => ({
            "@type": "Review",
            author: {
              "@type": "Person",
              name: r.author_name || "Client vérifié",
            },
            datePublished: r.created_at,
            reviewBody: r.comment,
            reviewRating: {
              "@type": "Rating",
              ratingValue: r.rating,
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {}),
  };
}
