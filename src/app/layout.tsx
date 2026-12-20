import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { CurrencyProvider } from "@/context/CurrencyContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { PromoTopBar } from "@/components/ads/PromoTopBar";
import { FloatingWhatsAppButton } from "@/components/chat/FloatingWhatsAppButton";
import { PushNotificationPrompt } from "@/components/notifications/PushNotificationPrompt";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import type { ShopAd } from "@/types/shop";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://www.luxebeaute-diverscosmetique-kanakomo.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kanakomo Beauté — Cosmétiques, Pommades & Produits Divers",
    template: "%s | Kanakomo Beauté",
  },
  description:
    "Pommades au beurre de karité pur, soins visage & cheveux, parfums orientaux, savons noirs et produits divers. Paiement à la livraison, carte bancaire, Orange Money, Wave & Mobicash.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: SITE_URL,
    siteName: "Kanakomo Beauté",
    title: "Kanakomo Beauté — Cosmétiques, Pommades & Produits Divers",
    description:
      "Cosmétiques naturels, pommades au beurre de karité, parfums orientaux et produits divers. Livraison rapide & Paiement à la livraison, Carte bancaire, Orange Money, Wave.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kanakomo Beauté — Cosmétiques, Pommades & Produits Divers",
    description:
      "Pommades au beurre de karité pur, soins visage & cheveux, parfums orientaux & produits divers.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kanakomo Beauté",
  },
  formatDetection: {
    telephone: false,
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

  return (
    <html lang="fr" className="h-full antialiased overflow-x-hidden">
      <body className="min-h-dvh flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden">
        <CurrencyProvider>
          <WishlistProvider userId={user?.id ?? null}>
            <CartProvider>
              <PromoTopBar ad={topBarAd} />
              <Navbar userEmail={user?.email ?? null} isAdmin={isAdmin} />
              <CartDrawer />
              <main className="flex-1">{children}</main>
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
