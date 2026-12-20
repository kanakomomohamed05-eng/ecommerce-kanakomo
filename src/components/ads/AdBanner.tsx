"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Megaphone,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Film,
} from "lucide-react";
import type { ShopAd } from "@/types/shop";

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id
        ? `https://www.youtube.com/embed/${id}?autoplay=0&rel=0&modestbranding=1`
        : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) {
        return `https://www.youtube.com/embed/${v}?autoplay=0&rel=0&modestbranding=1`;
      }
      const parts = u.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "embed") && parts[1]) {
        return `https://www.youtube.com/embed/${parts[1]}?autoplay=0&rel=0&modestbranding=1`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function AdBanner({ ad }: { ad: ShopAd }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);

  const isVideo = ad.media_type === "video" && Boolean(ad.video_url);
  const ytEmbed =
    isVideo && ad.video_url ? getYouTubeEmbedUrl(ad.video_url) : null;
  const hasMedia = isVideo || Boolean(ad.image_url);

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

  return (
    <div className="relative overflow-hidden rounded-3xl border border-amber-500/25 bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950/40 p-5 sm:p-8 shadow-xl">
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        <div className={`min-w-0 ${hasMedia ? "md:col-span-6 lg:col-span-7" : "md:col-span-12"}`}>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            {isVideo ? (
              <Film className="h-3.5 w-3.5" />
            ) : (
              <Megaphone className="h-3.5 w-3.5" />
            )}
            {ad.badge_text || (isVideo ? "Publicité Vidéo" : "Publicité")}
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

        {isVideo && ad.video_url ? (
          <div className="md:col-span-6 lg:col-span-5">
            {ytEmbed ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
                <iframe
                  src={ytEmbed}
                  title={ad.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            ) : (
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black group">
                <video
                  ref={videoRef}
                  src={ad.video_url}
                  poster={ad.image_url || undefined}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={paused ? "Lire la vidéo" : "Mettre en pause"}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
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
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : ad.image_url ? (
          <div className="md:col-span-6 lg:col-span-5">
            <img
              src={ad.image_url}
              alt={ad.title}
              className="aspect-[16/10] w-full rounded-2xl object-cover border border-white/10"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
