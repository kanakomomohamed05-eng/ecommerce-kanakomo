"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    if (isStandalone) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (window.localStorage.getItem("kanakomo_install_dismissed")) return;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (dismissed || !deferredPrompt) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  return (
    <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-3 right-16 sm:left-6 sm:right-auto sm:max-w-sm z-30 flex items-center gap-3 rounded-2xl border border-amber-500/35 bg-zinc-900/95 p-3 shadow-2xl backdrop-blur print:hidden">
      <img
        src="/icon-192.png"
        alt="Kanakomo Beauté"
        width={40}
        height={40}
        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-amber-500/40"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-white">
          Installer Kanakomo Beauté
        </p>
        <p className="truncate text-[11px] text-zinc-400">
          App rapide Android &amp; Windows
        </p>
      </div>
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        Installer
      </button>
      <button
        type="button"
        aria-label="Fermer"
        onClick={() => {
          window.localStorage.setItem("kanakomo_install_dismissed", "1");
          setDismissed(true);
        }}
        className="text-zinc-500 hover:text-white cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
