"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function FloatingWhatsAppButton() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const fetchUnread = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user || !active) return;

        const { count } = await supabase
          .from("shop_messages")
          .select("id", { count: "exact", head: true })
          .neq("sender_id", user.id)
          .eq("is_read", false);

        if (active) {
          setUnreadCount(count ?? 0);
        }
      } catch {
        // Ignore unauthenticated errors
      }
    };

    void fetchUnread();
    const timer = setInterval(() => void fetchUnread(), 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pathname]);

  if (pathname === "/chat" || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <Link
      href="/chat"
      aria-label="Discuter sur WhatsApp avec Mohamed Kanakomo"
      className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] right-4 sm:right-6 z-30 inline-flex items-center gap-2 rounded-full bg-[#00a884] px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-emerald-950/50 transition hover:scale-105 hover:bg-emerald-500 print:hidden"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp Direct</span>
      {unreadCount > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-extrabold text-zinc-950 shadow">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </Link>
  );
}
