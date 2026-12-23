import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const PRIVATE_PATHS = [
  "/admin",
  "/account",
  "/api/",
  "/auth/",
  "/checkout",
  "/cart",
  "/wishlist",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/chat",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products", "/guides", "/install", "/contact", "/legal/", "/llms.txt", "/llms-full.txt"],
        disallow: PRIVATE_PATHS,
      },
      {
        userAgent: [
          "Googlebot",
          "Googlebot-Image",
          "Bingbot",
          "DuckDuckBot",
          "Applebot",
          "YandexBot",
          "Baiduspider",
        ],
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Perplexity-User",
          "ClaudeBot",
          "Claude-Web",
          "anthropic-ai",
          "Google-Extended",
          "Applebot-Extended",
          "Meta-ExternalAgent",
          "Amazonbot",
          "YouBot",
          "MistralAI-User",
        ],
        allow: [
          "/",
          "/products",
          "/guides",
          "/install",
          "/contact",
          "/llms.txt",
          "/llms-full.txt",
          "/sitemap.xml",
        ],
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
