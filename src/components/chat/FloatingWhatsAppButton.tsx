"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";

export function FloatingWhatsAppButton() {
  const pathname = usePathname();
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
    </Link>
  );
}
