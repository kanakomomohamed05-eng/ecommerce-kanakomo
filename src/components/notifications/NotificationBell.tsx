"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Sparkles, Package, MessageCircle, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ShopNotification } from "@/types/shop";

const READ_AT_KEY = "kanakomo_notif_read_at_v1";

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

function formatShortTime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ShopNotification[]>([]);
  const [lastReadAt, setLastReadAt] = useState<number>(0);
  const [pushState, setPushState] = useState<"idle" | "granted" | "unsupported">("idle");
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const saved = window.localStorage.getItem(READ_AT_KEY);
        if (saved && active) setLastReadAt(Number(saved) || 0);
      } catch {
        // ignore
      }

      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      ) {
        if (active) setPushState("unsupported");
      } else if (Notification.permission === "granted") {
        if (active) setPushState("granted");
      }

      const supabase = createClient();
      const { data } = await supabase
        .from("shop_notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);

      if (active && data) {
        setItems(data as ShopNotification[]);
      }
    };

    void init();

    const supabase = createClient();
    const channel = supabase
      .channel("shop_notifications_live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "shop_notifications" },
        () => {
          void init();
        }
      )
      .subscribe();

    const poll = setInterval(() => {
      void init();
    }, 20000);

    return () => {
      active = false;
      clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  const unreadCount = useMemo(
    () =>
      items.filter((n) => new Date(n.created_at).getTime() > lastReadAt).length,
    [items, lastReadAt]
  );

  const markAllRead = () => {
    const now = Date.now();
    setLastReadAt(now);
    try {
      window.localStorage.setItem(READ_AT_KEY, String(now));
    } catch {
      // ignore
    }
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) markAllRead();
  };

  const enablePush = async () => {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) return;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return;
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      setPushState("granted");
    } catch {
      // ignore
    }
  };

  const renderIcon = (kind: string) => {
    if (kind === "order") return <Package className="h-4 w-4 text-emerald-400" />;
    if (kind === "chat") return <MessageCircle className="h-4 w-4 text-sky-400" />;
    if (kind === "stock") return <AlertTriangle className="h-4 w-4 text-rose-400" />;
    return <Sparkles className="h-4 w-4 text-amber-400" />;
  };

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        title="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300 transition hover:border-amber-500/40 hover:text-amber-300 cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-zinc-950">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-18 sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-96 z-50 overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900/80 px-4 py-3">
            <span className="text-sm font-bold text-white">
              Notifications ({items.length})
            </span>
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Tout lu
            </button>
          </div>

          {pushState === "idle" && (
            <div className="flex items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5 text-xs">
              <span className="text-amber-200">
                Recevoir les alertes même site fermé
              </span>
              <button
                type="button"
                onClick={() => void enablePush()}
                className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-zinc-950 hover:bg-amber-400 cursor-pointer"
              >
                Activer
              </button>
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
            {items.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                Aucune notification pour le moment.
              </div>
            ) : (
              items.map((n) => (
                <Link
                  key={n.id}
                  href={n.url || "/"}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-white/5"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 border border-white/10">
                    {renderIcon(n.kind)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white line-clamp-1">
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400 line-clamp-2">
                      {n.body}
                    </p>
                    <p className="mt-1 text-[10px] text-zinc-500">
                      {formatShortTime(n.created_at)}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
