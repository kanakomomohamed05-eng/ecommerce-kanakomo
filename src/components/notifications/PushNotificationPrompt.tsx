"use client";

import { useEffect, useState } from "react";
import { Bell, X, Check } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushNotificationPrompt() {
  const [visible, setVisible] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [done, setDone] = useState(false);

  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (
      !vapidKey ||
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      return;
    }

    const dismissed = window.localStorage.getItem("kanakomo_push_dismissed");
    if (dismissed || Notification.permission === "granted" || Notification.permission === "denied") {
      // Silently ensure service worker is registered if already granted
      if (Notification.permission === "granted") {
        void navigator.serviceWorker.register("/sw.js");
      }
      return;
    }

    const timer = setTimeout(() => setVisible(true), 4000);
    return () => clearTimeout(timer);
  }, [vapidKey]);

  const handleEnable = async () => {
    if (!vapidKey) return;
    setSubscribing(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setVisible(false);
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });

      setDone(true);
      setTimeout(() => setVisible(false), 2200);
    } catch {
      setVisible(false);
    } finally {
      setSubscribing(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 sm:left-6 sm:right-auto sm:max-w-sm z-30 rounded-2xl border border-amber-500/30 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur print:hidden">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
          {done ? <Check className="h-5 w-5 text-emerald-400" /> : <Bell className="h-5 w-5" />}
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-white">
            {done
              ? "Notifications activées !"
              : "Recevez nos promos même hors ligne"}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {done
              ? "Vous recevrez les offres et nouveautés Kanakomo Beauté."
              : "Activez les alertes pour recevoir nos publicités, codes promo et messages même quand la boutique est fermée."}
          </p>
          {!done && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={subscribing}
                onClick={() => void handleEnable()}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
              >
                {subscribing ? "Activation..." : "Activer les offres"}
              </button>
              <button
                type="button"
                onClick={() => {
                  window.localStorage.setItem("kanakomo_push_dismissed", "1");
                  setVisible(false);
                }}
                className="rounded-lg px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Plus tard
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            window.localStorage.setItem("kanakomo_push_dismissed", "1");
            setVisible(false);
          }}
          className="text-zinc-500 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
