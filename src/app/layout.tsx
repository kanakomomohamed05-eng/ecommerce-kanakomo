import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { getAuthContext } from "@/lib/supabase/server";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  title: "Kanakomo Beauté — Cosmétiques, Pommades & Produits Divers",
  description:
    "Pommades au beurre de karité pur, soins visage & cheveux, parfums orientaux, savons noirs et produits divers. Paiement sécurisé par carte bancaire et carte prépayée.",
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
  const { user, isAdmin } = await getAuthContext();

  return (
    <html lang="fr" className="h-full antialiased overflow-x-hidden">
      <body className="min-h-dvh flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden">
        <WishlistProvider userId={user?.id ?? null}>
          <CartProvider>
            <Navbar userEmail={user?.email ?? null} isAdmin={isAdmin} />
            <CartDrawer />
            <main className="flex-1">{children}</main>
            <Footer />
          </CartProvider>
        </WishlistProvider>
      </body>
    </html>
  );
}
