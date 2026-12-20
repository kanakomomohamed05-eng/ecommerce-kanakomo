"use client";

import { useState } from "react";
import Link from "next/link";
import { Megaphone, X, ArrowRight } from "lucide-react";
import type { ShopAd } from "@/types/shop";

export function PromoTopBar({ ad }: { ad: ShopAd | null }) {
  const [dismissed, setDismissed] = useState(false);

  if (!ad || dismissed) return null;

  return (
    <div className="relative bg-gradient-to-r from-amber-600 via-orange-500 to-rose-500 px-3 py-2 text-xs text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 pr-7 text-center">
        <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          <Megaphone className="h-3 w-3" />
          {ad.badge_text || "PROMO"}
        </span>
        <span className="font-medium">{ad.title}</span>
        <Link
          href={ad.cta_href || "/products"}
          className="inline-flex items-center gap-1 font-bold underline decoration-white/60 underline-offset-2 hover:decoration-white"
        >
          {ad.cta_label}
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Fermer la bannière"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-white/80 hover:bg-black/20 hover:text-white cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
