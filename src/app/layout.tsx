import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { CurrencyProvider } from "@/context/CurrencyContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { PromoTopBar } from "@/components/ads/PromoTopBar";
import { GlobalLuxuryAdShowcase } from "@/components/ads/GlobalLuxuryAdShowcase";
import { FloatingWhatsAppButton } from "@/components/chat/FloatingWhatsAppButton";
import { PushNotificationPrompt } from "@/components/notifications/PushNotificationPrompt";
import { InstallAppBanner } from "@/components/pwa/InstallAppBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import {
  DEFAULT_OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo";
import type { ShopAd } from "@/types/shop";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#09090b" },
  ],
};

const verificationOther: Record<string, string> = {};
if (process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION) {
  verificationOther["msvalidate.01"] =
    process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: "Mohamed Kanakomo", url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "shopping",
  referrer: "origin-when-cross-origin",
  alternates: {
    canonical: "/",
    languages: {
      fr: "/",
      "fr-FR": "/",
      "fr-ML": "/",
      "x-default": "/",
    },
    types: {
      "text/plain": "/llms.txt",
    },
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Cosmétiques naturels, pommades au beurre de karité et produits divers`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      "Pommades au beurre de karité pur, soins visage & cheveux, parfums orientaux & produits divers. Livraison rapide 24/48h.",
    images: [DEFAULT_OG_IMAGE],
  },
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.NEXT_PUBLIC_YANDEX_VERIFICATION
      ? { yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION }
      : {}),
    ...(Object.keys(verificationOther).length > 0
      ? { other: verificationOther }
      : {}),
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: SITE_NAME,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-144.png", sizes: "144x144", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-pommade.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ user, isAdmin }, supabase] = await Promise.all([
    getAuthContext(),
    createClient(),
  ]);

  const { data: topAds } = await supabase
    .from("shop_ads")
    .select("*")
    .eq("is_active", true)
    .eq("placement", "top_bar")
    .order("sort_order", { ascending: true })
    .limit(1);

  const topBarAd = ((topAds ?? []) as ShopAd[])[0] ?? null;
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

  return (
    <html lang="fr" className="h-full antialiased overflow-x-hidden">
      <body className="min-h-dvh flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden">
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true});`}
            </Script>
          </>
        )}
        <JsonLd data={buildOrganizationJsonLd()} />
        <JsonLd data={buildWebSiteJsonLd()} />
        <CurrencyProvider>
          <WishlistProvider userId={user?.id ?? null}>
            <CartProvider>
              <PromoTopBar ad={topBarAd} />
              <Navbar userEmail={user?.email ?? null} isAdmin={isAdmin} />
              <CartDrawer />
              <main className="flex-1">{children}</main>
              <GlobalLuxuryAdShowcase />
              <InstallAppBanner />
              <PushNotificationPrompt />
              <FloatingWhatsAppButton />
              <Footer />
            </CartProvider>
          </WishlistProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}
