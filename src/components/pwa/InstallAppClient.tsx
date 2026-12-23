"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Download,
  Smartphone,
  Monitor,
  Apple,
  CheckCircle2,
  Share,
  PlusSquare,
  Sparkles,
  ExternalLink,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type DetectedPlatform = "android" | "ios" | "windows" | "macos" | "linux" | "other";

function detectPlatform(): DetectedPlatform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/windows/i.test(ua)) return "windows";
  if (/macintosh|mac os x/i.test(ua)) return "macos";
  if (/linux/i.test(ua)) return "linux";
  return "other";
}

const emptySubscribe = () => () => {};

function getIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

export function InstallAppClient({ apkUrl }: { apkUrl: string | null }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const platform = useSyncExternalStore<DetectedPlatform>(
    emptySubscribe,
    detectPlatform,
    () => "other"
  );
  const isStandalone = useSyncExternalStore(
    emptySubscribe,
    getIsStandalone,
    () => false
  );
  const [installedByEvent, setInstalledByEvent] = useState(false);
  const installed = isStandalone || installedByEvent;
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setInstalledByEvent(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setInstalledByEvent(true);
        setDeferredPrompt(null);
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Hero Card */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-950/30 p-6 sm:p-10">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <img
            src="/icon-pommade.png"
            alt="Application Kanakomo Beauté"
            width={88}
            height={88}
            className="h-20 w-20 sm:h-22 sm:w-22 shrink-0 rounded-2xl object-cover ring-2 ring-amber-500/50 shadow-xl shadow-amber-500/20"
          />
          <div className="flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Application Officielle • Android, Windows, iOS, macOS &amp; Linux
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Installer Kanakomo Beauté
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-300">
              Installez notre application légère sur votre téléphone Android,
              iPhone/iPad, PC Windows, Mac (macOS) ou ordinateur Linux pour
              commander en 1 clic, suivre vos colis et recevoir nos promotions.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {installed ? (
                <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Application déjà installée sur cet appareil
                </div>
              ) : deferredPrompt ? (
                <button
                  type="button"
                  disabled={installing}
                  onClick={() => void handleInstallClick()}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  {installing
                    ? "Installation en cours..."
                    : platform === "android"
                      ? "Installer l'App sur Android (1 clic)"
                      : platform === "windows"
                        ? "Installer le logiciel sur Windows (1 clic)"
                        : "Installer l'application (1 clic)"}
                </button>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-950/70 px-4 py-2.5 text-xs font-medium text-zinc-300">
                  Suivez le guide ci-dessous pour votre appareil (
                  {platform === "android"
                    ? "Android"
                    : platform === "ios"
                      ? "iPhone / iPad"
                      : platform === "windows"
                        ? "Windows"
                        : platform === "macos"
                          ? "macOS"
                          : platform === "linux"
                            ? "Linux"
                            : "Ordinateur / Mobile"}
                  )
                </span>
              )}

              {apkUrl && (
                <a
                  href={apkUrl}
                  download
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                >
                  <Download className="h-4 w-4" />
                  Télécharger le fichier APK Android
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Platform Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Android */}
        <section
          className={`rounded-2xl border p-6 ${
            platform === "android"
              ? "border-emerald-500/50 bg-emerald-500/10"
              : "border-white/10 bg-zinc-900/60"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">Android (App / APK)</h2>
              <p className="text-xs text-zinc-400">Chrome, Edge, Samsung Internet</p>
            </div>
          </div>

          <ol className="mt-5 space-y-2.5 text-sm text-zinc-300 list-decimal list-inside">
            <li>
              Ouvrez ce site dans <strong>Google Chrome</strong> sur Android.
            </li>
            <li>
              Appuyez sur le bouton <strong>Installer l&apos;App (1 clic)</strong>{" "}
              ci-dessus, ou sur le menu <strong>⋮</strong> en haut à droite.
            </li>
            <li>
              Choisissez <strong>« Installer l&apos;application »</strong> (ou{" "}
              <em>Ajouter à l&apos;écran d&apos;accueil</em>) puis confirmez.
            </li>
          </ol>

          <p className="mt-4 rounded-xl border border-white/10 bg-zinc-950/60 p-3 text-xs text-zinc-400">
            Aucun téléchargement lourd ni avertissement « Sources inconnues » :
            l&apos;application s&apos;installe instantanément avec son icône pot de
            pommade et se met à jour automatiquement.
          </p>
        </section>

        {/* Windows */}
        <section
          className={`rounded-2xl border p-6 ${
            platform === "windows"
              ? "border-sky-500/50 bg-sky-500/10"
              : "border-white/10 bg-zinc-900/60"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Monitor className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">Windows (PC)</h2>
              <p className="text-xs text-zinc-400">Microsoft Edge &amp; Google Chrome</p>
            </div>
          </div>

          <ol className="mt-5 space-y-2.5 text-sm text-zinc-300 list-decimal list-inside">
            <li>
              Cliquez sur <strong>Installer sur Windows (1 clic)</strong>{" "}
              ci-dessus, ou sur l&apos;icône d&apos;installation dans la barre
              d&apos;adresse (à droite de l&apos;URL).
            </li>
            <li>
              Cliquez sur <strong>« Installer »</strong> dans la fenêtre qui
              s&apos;affiche.
            </li>
            <li>
              Le logiciel <strong>Kanakomo Beauté</strong> apparaît dans votre{" "}
              <strong>Menu Démarrer</strong> et sur votre{" "}
              <strong>Bureau Windows</strong> dans une fenêtre dédiée.
            </li>
          </ol>

          <p className="mt-4 rounded-xl border border-white/10 bg-zinc-950/60 p-3 text-xs text-zinc-400">
            Idéal pour gérer vos commandes et votre espace Admin comme un vrai
            logiciel Windows natif.
          </p>
        </section>

        {/* iOS */}
        <section
          className={`rounded-2xl border p-6 ${
            platform === "ios"
              ? "border-amber-500/50 bg-amber-500/10"
              : "border-white/10 bg-zinc-900/60"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Apple className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">iOS (iPhone &amp; iPad)</h2>
              <p className="text-xs text-zinc-400">Navigateur Safari</p>
            </div>
          </div>

          <ol className="mt-5 space-y-2.5 text-sm text-zinc-300 list-decimal list-inside">
            <li>
              Ouvrez ce site dans <strong>Safari</strong> sur votre iPhone ou
              iPad.
            </li>
            <li>
              Appuyez sur le bouton{" "}
              <span className="inline-flex items-center gap-1 font-semibold text-white">
                <Share className="h-3.5 w-3.5 text-amber-400" />
                Partager
              </span>{" "}
              en bas de l&apos;écran.
            </li>
            <li>
              Faites défiler et appuyez sur{" "}
              <span className="inline-flex items-center gap-1 font-semibold text-white">
                <PlusSquare className="h-3.5 w-3.5 text-amber-400" />
                Sur l&apos;écran d&apos;accueil
              </span>{" "}
              puis sur <strong>Ajouter</strong>.
            </li>
          </ol>

          <p className="mt-4 rounded-xl border border-white/10 bg-zinc-950/60 p-3 text-xs text-zinc-400">
            L&apos;icône pot de pommade Kanakomo Beauté s&apos;ajoute sur votre
            écran d&apos;accueil iOS et s&apos;ouvre en plein écran.
          </p>
        </section>

        {/* macOS & Linux */}
        <section
          className={`rounded-2xl border p-6 ${
            platform === "macos" || platform === "linux"
              ? "border-purple-500/50 bg-purple-500/10"
              : "border-white/10 bg-zinc-900/60"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300">
              <Monitor className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">macOS &amp; Linux</h2>
              <p className="text-xs text-zinc-400">Safari Mac, Chrome, Brave, Edge</p>
            </div>
          </div>

          <ol className="mt-5 space-y-2.5 text-sm text-zinc-300 list-decimal list-inside">
            <li>
              <strong>Sur macOS (Safari)</strong> : cliquez sur{" "}
              <strong>Fichier → Ajouter au Dock</strong> dans la barre de menu.
            </li>
            <li>
              <strong>Sur macOS / Linux (Chrome, Brave, Edge)</strong> : cliquez
              sur le bouton <strong>Installer (1 clic)</strong> ci-dessus ou sur
              l&apos;icône d&apos;installation dans la barre d&apos;adresse.
            </li>
            <li>
              Lancez <strong>Kanakomo Beauté</strong> directement depuis votre
              Dock Mac ou votre lanceur d&apos;applications Linux.
            </li>
          </ol>

          <p className="mt-4 rounded-xl border border-white/10 bg-zinc-950/60 p-3 text-xs text-zinc-400">
            Compatible 100 % avec MacBook, iMac, Ubuntu, Fedora, Debian et tous
            les écrans Retina / 4K.
          </p>
        </section>
      </div>

      {/* Bottom CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-6">
        <div>
          <p className="text-sm font-bold text-white">
            Besoin d&apos;aide pour l&apos;installation ?
          </p>
          <p className="text-xs text-zinc-400">
            Écrivez-nous sur WhatsApp au +223 64 27 29 18 ou +223 70 55 37 66.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
        >
          Retourner à la boutique →
        </Link>
      </div>
    </div>
  );
}
