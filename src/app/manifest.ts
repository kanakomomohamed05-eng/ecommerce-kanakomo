import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kanakomo Beauté — Cosmétiques, Pommades & Divers",
    short_name: "Kanakomo",
    description:
      "Boutique en ligne de cosmétiques naturels, pommades au beurre de karité, huiles capillaires, parfums et produits divers.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    orientation: "portrait-primary",
  };
}
