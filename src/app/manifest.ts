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
    display_override: ["standalone", "minimal-ui"],
    prefer_related_applications: false,
    background_color: "#09090b",
    theme_color: "#09090b",
    orientation: "portrait-primary",
    categories: ["shopping", "beauty", "lifestyle"],
    shortcuts: [
      {
        name: "Boutique & Catalogue",
        short_name: "Boutique",
        url: "/products",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Pommades & Baumes",
        short_name: "Pommades",
        url: "/products?category=pommades-baumes",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "WhatsApp Direct",
        short_name: "WhatsApp",
        url: "/chat",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
    icons: [
      {
        src: "/icon-48.png",
        sizes: "48x48",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-96.png",
        sizes: "96x96",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-144.png",
        sizes: "144x144",
        type: "image/png",
        purpose: "any",
      },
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
        purpose: "any",
      },
      {
        src: "/icon-pommade.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      {
        src: "/luxebeaute.webp",
        sizes: "1200x900",
        type: "image/webp",
        label: "Boutique Kanakomo Beauté — Pommades & Cosmétiques Naturels",
      },
    ],
  };
}
