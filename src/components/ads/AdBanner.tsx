import Link from "next/link";
import { ArrowRight, Megaphone } from "lucide-react";
import type { ShopAd } from "@/types/shop";

export function AdBanner({ ad }: { ad: ShopAd }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-amber-500/25 bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950/40 p-6 sm:p-8 shadow-xl">
      <div className="grid items-center gap-6 md:grid-cols-12">
        <div className={ad.image_url ? "md:col-span-8" : "md:col-span-12"}>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Megaphone className="h-3.5 w-3.5" />
            {ad.badge_text || "Publicité"}
          </span>
          <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {ad.title}
          </h2>
          <p className="mt-2 text-sm text-zinc-300 max-w-2xl">{ad.subtitle}</p>
          <Link
            href={ad.cta_href || "/products"}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            {ad.cta_label || "Découvrir"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {ad.image_url && (
          <div className="md:col-span-4">
            <img
              src={ad.image_url}
              alt={ad.title}
              className="aspect-[16/10] w-full rounded-2xl object-cover border border-white/10"
            />
          </div>
        )}
      </div>
    </div>
  );
}
