"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  X,
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  Film,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Download,
  Clock,
} from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import {
  OFFICIAL_MASTER_AD,
  PROMO_CATEGORIES,
  PROMO_EPISODES,
  type PromoCategory,
} from "@/lib/promoCampaign";

export function GlobalLuxuryAdShowcase() {
  const pathname = usePathname();
  const { formatEur } = useCurrency();
  const videoRef = useRef<HTMLVideoElement>(null);
  const modalVideoRef = useRef<HTMLVideoElement>(null);

  const isCompactDefault =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register");

  const [expanded, setExpanded] = useState(!isCompactDefault);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [activeCat, setActiveCat] = useState<PromoCategory>("all");

  // Sur la page dédiée /publicite, on affiche déjà la version complète en haut de page
  if (pathname === "/publicite") {
    return null;
  }

  const filteredEpisodes =
    activeCat === "all"
      ? PROMO_EPISODES
      : PROMO_EPISODES.filter((ep) => ep.category === activeCat);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_MASTER_AD.promoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <>
      <section
        aria-label="Démonstration Publicitaire Complète Luxe Beauté Kanakomo"
        className="relative border-t border-amber-500/25 bg-gradient-to-b from-zinc-950 via-zinc-900/95 to-zinc-950"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.16),_transparent_65%)]" />

        <div className="relative mx-auto max-w-7xl px-3 py-8 sm:px-6 sm:py-10 lg:px-8">
          {/* Header Bar — always visible, adaptive on mobile/tablet/desktop */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-zinc-900/80 px-4 py-3 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 shadow-lg shadow-amber-500/25">
                <Film className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    <Sparkles className="h-3 w-3" />
                    Pub Officielle • 20 Morceaux (01:20 chacun)
                  </span>
                  <span className="hidden text-xs text-zinc-400 sm:inline">
                    Démonstration complète adaptative tous appareils
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm font-bold text-white sm:text-base">
                  Découvrez Luxe Beauté Kanakomo en Vidéo &amp; Profitez de{" "}
                  <span className="text-amber-400">-10% (BIENVENUE10)</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Code copié !
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    BIENVENUE10
                  </>
                )}
              </button>

              <Link
                href="/publicite"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-400"
              >
                Tout voir (20)
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-950/70 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-white/25 hover:text-white cursor-pointer"
              >
                {expanded ? (
                  <>
                    Réduire
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Afficher la pub
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Expandable Full Adaptive Ad Showcase */}
          {expanded && (
            <div className="mt-5 space-y-6">
              {/* Main 12-Col Responsive Video + High-Converting Offer Card */}
              <div className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-3xl border border-amber-500/25 bg-gradient-to-br from-zinc-900 via-zinc-950 to-amber-950/30 p-4 shadow-2xl shadow-amber-500/10 sm:p-6 lg:grid-cols-12 lg:p-7">
                {/* Video Player (Adaptive 16:9 on all screens) */}
                <div className="lg:col-span-7">
                  <div className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-amber-500/30 bg-black shadow-xl">
                    <video
                      ref={videoRef}
                      src={OFFICIAL_MASTER_AD.videoUrl}
                      poster={OFFICIAL_MASTER_AD.posterUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />

                    {/* Top badge */}
                    <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-[11px] font-bold text-amber-300 backdrop-blur">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                        {OFFICIAL_MASTER_AD.badge}
                      </span>
                    </div>

                    {/* Controls */}
                    <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={paused ? "Lire" : "Pause"}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white backdrop-blur transition hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                      >
                        {paused ? (
                          <Play className="h-4 w-4 fill-current" />
                        ) : (
                          <Pause className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={muted ? "Activer le son" : "Couper le son"}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white backdrop-blur transition hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                      >
                        {muted ? (
                          <VolumeX className="h-4 w-4" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCinemaOpen(true)}
                        aria-label="Ouvrir en mode cinéma plein écran"
                        className="flex h-9 items-center gap-1.5 rounded-full bg-amber-500 px-3 text-xs font-bold text-zinc-950 shadow-lg transition hover:bg-amber-400 cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Cinéma</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Offer & Action Panel */}
                <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Campagne Luxe Beauté 2026
                    </span>
                    <h2 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                      Révélez votre éclat avec nos{" "}
                      <span className="luxe-gold-text">
                        Soins Naturels Royaux
                      </span>
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                      {OFFICIAL_MASTER_AD.subtitle}
                    </p>
                  </div>

                  {/* Quick Trust Stats */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-zinc-900/70 p-3 text-center">
                    <div>
                      <p className="text-sm font-extrabold text-amber-400 sm:text-base">
                        20 × 01:20
                      </p>
                      <p className="text-[11px] text-zinc-400">Spots HD</p>
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-white sm:text-base">
                        -10%
                      </p>
                      <p className="text-[11px] text-zinc-400">BIENVENUE10</p>
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-emerald-400 sm:text-base">
                        24/48h
                      </p>
                      <p className="text-[11px] text-zinc-400">Livraison</p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2.5">
                    <Link
                      href="/products"
                      className="luxe-btn-shine inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:scale-[1.01]"
                    >
                      Commander maintenant
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/chat"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-3 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp
                    </Link>
                    <Link
                      href="/install"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-3 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-300"
                    >
                      <Download className="h-4 w-4" />
                      App
                    </Link>
                  </div>
                </div>
              </div>

              {/* Filterable 20-Episode Campaign Strip (Responsive Horizontal Carousel on Mobile, Grid on Desktop) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white sm:text-base">
                      Les 20 Morceaux Publicitaires (01:20 chacun)
                    </h3>
                    <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300 sm:inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-amber-400" />
                      26 min 40 au total
                    </span>
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {PROMO_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCat(cat.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                          activeCat === cat.id
                            ? "bg-amber-500 text-zinc-950"
                            : "border border-white/10 bg-zinc-900/80 text-zinc-300 hover:border-amber-500/40 hover:text-white"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Horizontal Snap Carousel — smooth on Touch Mobile, Tablet & Desktop */}
                <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:thin]">
                  {filteredEpisodes.map((ep) => (
                    <Link
                      key={ep.num}
                      href={ep.href}
                      className="luxe-card group flex w-[250px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/85 transition hover:border-amber-500/50 sm:w-[270px]"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                        <img
                          src={ep.imageUrl}
                          alt={ep.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-transparent" />
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur">
                          N°{String(ep.num).padStart(2, "0")}/20 • {ep.duration}
                        </span>
                        <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-amber-500 px-2 py-0.5 text-[11px] font-extrabold text-zinc-950">
                          {ep.priceCents !== null
                            ? formatEur(ep.priceCents)
                            : ep.priceLabel}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3.5">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                            {ep.tag}
                          </p>
                          <h4 className="mt-1 line-clamp-1 text-sm font-bold text-white group-hover:text-amber-300 transition">
                            {ep.title}
                          </h4>
                          <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                            {ep.summary}
                          </p>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs font-semibold text-amber-300">
                          <span>{ep.ctaLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Fullscreen Cinema Modal */}
      {cinemaOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mode Cinéma Publicité Luxe Beauté Kanakomo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-md sm:p-6"
          onClick={() => setCinemaOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-amber-500/40 bg-zinc-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  {OFFICIAL_MASTER_AD.badge}
                </p>
                <p className="text-sm font-bold text-white sm:text-base">
                  {OFFICIAL_MASTER_AD.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCinemaOpen(false)}
                aria-label="Fermer le mode cinéma"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-zinc-900 text-zinc-300 hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <video
                ref={modalVideoRef}
                src={OFFICIAL_MASTER_AD.videoUrl}
                poster={OFFICIAL_MASTER_AD.posterUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3 sm:px-6">
              <p className="text-xs text-zinc-300">
                Code promo <strong className="text-amber-400">BIENVENUE10</strong>{" "}
                (-10%) • Livraison offerte dès 50 € (32 800 FCFA)
              </p>
              <Link
                href="/products"
                onClick={() => setCinemaOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400"
              >
                Découvrir les produits
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
