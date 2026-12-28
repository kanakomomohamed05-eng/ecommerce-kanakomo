"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  Clock,
  Film,
  MessageCircle,
  Download,
  ShieldCheck,
  Truck,
  Star,
} from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import {
  OFFICIAL_MASTER_AD,
  PROMO_CATEGORIES,
  PROMO_EPISODES,
  type PromoCategory,
} from "@/lib/promoCampaign";

export function PublicitePageClient() {
  const { formatEur } = useCurrency();
  const [activeCat, setActiveCat] = useState<PromoCategory>("all");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const filteredEpisodes =
    activeCat === "all"
      ? PROMO_EPISODES
      : PROMO_EPISODES.filter((ep) => ep.category === activeCat);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2400);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 space-y-12">
      {/* Hero Theater */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-zinc-900 via-zinc-950 to-amber-950/35 p-5 shadow-2xl shadow-amber-500/10 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.22),_transparent_65%)]" />
        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Film className="h-3.5 w-3.5" />
              Démonstration Publicitaire Complète
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Luxe Beauté Kanakomo en{" "}
              <span className="luxe-gold-text">Vidéo Officielle HD</span>
            </h1>
            <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
              {OFFICIAL_MASTER_AD.subtitle}
            </p>

            {/* Promo Code Pills */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleCopy(OFFICIAL_MASTER_AD.promoCode)}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 cursor-pointer"
              >
                {copiedCode === OFFICIAL_MASTER_AD.promoCode ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                Code {OFFICIAL_MASTER_AD.promoCode} (-10%)
              </button>
              <button
                type="button"
                onClick={() => handleCopy(OFFICIAL_MASTER_AD.secondaryCode)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900 px-4 py-2.5 text-xs font-bold text-zinc-200 transition hover:border-amber-400/40 hover:text-amber-300 cursor-pointer"
              >
                {copiedCode === OFFICIAL_MASTER_AD.secondaryCode ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                Code {OFFICIAL_MASTER_AD.secondaryCode}
              </button>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/products"
                className="luxe-btn-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25"
              >
                Explorer la boutique
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/chat"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/25"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Direct
              </Link>
              <Link
                href="/install"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900 px-4 py-3 text-sm font-semibold text-zinc-200 hover:border-amber-400/50"
              >
                <Download className="h-4 w-4" />
                Installer l&apos;App
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-amber-500/35 bg-black shadow-2xl">
              <video
                src={OFFICIAL_MASTER_AD.videoUrl}
                poster={OFFICIAL_MASTER_AD.posterUrl}
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Publicité officielle complète • Son français HD • 01:20
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                Série complète : 20 morceaux × 01:20 (26 min 40)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="luxe-card flex items-center gap-3.5 rounded-2xl p-4">
          <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-400">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Livraison Rapide 24/48h</p>
            <p className="text-xs text-zinc-400">Offerte dès 50 € (32 800 FCFA)</p>
          </div>
        </div>
        <div className="luxe-card flex items-center gap-3.5 rounded-2xl p-4">
          <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Paiement Multi-Modes</p>
            <p className="text-xs text-zinc-400">
              Orange Money, Wave, Mobicash, Carte &amp; Livraison
            </p>
          </div>
        </div>
        <div className="luxe-card flex items-center gap-3.5 rounded-2xl p-4">
          <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-400">
            <Star className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">4,9 / 5 Avis Clients</p>
            <p className="text-xs text-zinc-400">
              Pommades, soins visage, cheveux &amp; parfums authentiques
            </p>
          </div>
        </div>
      </section>

      {/* 20 Episodes Grid */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Campagne Complète • 20 Morceaux × 01:20
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Les 20 Épisodes Publicitaires Luxe Beauté
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PROMO_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeCat === cat.id
                    ? "bg-amber-500 text-zinc-950"
                    : "border border-white/10 bg-zinc-900 text-zinc-300 hover:border-amber-500/40 hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredEpisodes.map((ep) => (
            <Link
              key={ep.num}
              href={ep.href}
              className="luxe-card group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/85 transition hover:border-amber-500/50"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                <img
                  src={ep.imageUrl}
                  alt={ep.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-bold text-amber-300 backdrop-blur">
                  Morceau {String(ep.num).padStart(2, "0")}/20 • {ep.duration}
                </span>
                <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-zinc-950">
                  {ep.priceCents !== null
                    ? formatEur(ep.priceCents)
                    : ep.priceLabel}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    {ep.tag}
                  </p>
                  <h3 className="mt-1 text-sm font-bold text-white group-hover:text-amber-300 transition">
                    {ep.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {ep.summary}
                  </p>
                  <p className="mt-2 inline-block rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-medium text-amber-200/90">
                    {ep.highlight}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs font-bold text-amber-300">
                  <span>{ep.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
