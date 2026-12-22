import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kanakomo Beauté — Cosmétiques, Pommades & Divers",
    short_name: "Kanakomo",
    description:
      "Boutique en ligne de cosmétiques naturels, pommades au beurre de karité, huiles capillaires, parfums orientaux et produits divers.",
    start_url: "/",
    scope: "/",
    lang: "fr",
    dir: "ltr",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    orientation: "portrait-primary",
    categories: ["shopping", "beauty", "lifestyle"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-pommade.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
