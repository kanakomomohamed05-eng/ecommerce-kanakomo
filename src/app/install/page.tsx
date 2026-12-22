import type { Metadata } from "next";
import { InstallAppClient } from "@/components/pwa/InstallAppClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_NAME, SITE_URL, buildBreadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Installer l'Application (Android, Windows & iOS)",
  description:
    "Téléchargez et installez l'application officielle Kanakomo Beauté en 1 clic sur Android, PC Windows et iPhone/iPad (iOS). Rapide, légère et gratuite.",
  alternates: {
    canonical: "/install",
  },
  openGraph: {
    title: `Installer l'Application ${SITE_NAME} — Android, Windows & iOS`,
    description:
      "Installez Kanakomo Beauté sur Android, Windows et iOS pour commander vos pommades, cosmétiques et parfums en 1 clic.",
    url: `${SITE_URL}/install`,
  },
};

export default function InstallPage() {
  const apkUrl = process.env.NEXT_PUBLIC_ANDROID_APK_URL?.trim() || null;

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "ShoppingApplication",
    operatingSystem: "Android, Windows, iOS",
    url: `${SITE_URL}/install`,
    image: `${SITE_URL}/icon-pommade.png`,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "EUR",
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={softwareJsonLd} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", url: "/" },
          { name: "Installer l'application", url: "/install" },
        ])}
      />
      <InstallAppClient apkUrl={apkUrl} />
    </div>
  );
}
