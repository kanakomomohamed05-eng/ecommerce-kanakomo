"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingBag,
  User,
  ShieldCheck,
  Search,
  Menu,
  X,
  Heart,
  MessageCircle,
  Download,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useCurrency } from "@/context/CurrencyContext";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import type { SupportedCurrency } from "@/types/shop";

interface NavbarProps {
  userEmail: string | null;
  isAdmin: boolean;
}

const NAV_LINKS = [
  { href: "/products", label: "Boutique" },
  { href: "/products?category=pommades-baumes", label: "Pommades" },
  { href: "/products?category=soins-visage", label: "Visage" },
  { href: "/products?category=cheveux-huiles", label: "Cheveux" },
  { href: "/products?category=parfums-brumes", label: "Parfums" },
  { href: "/products?category=divers-bien-etre", label: "Divers" },
  { href: "/guides", label: "Guides" },
  { href: "/publicite", label: "Publicité" },
];

export function Navbar({ userEmail, isAdmin }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, openCart } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { currency, setCurrency } = useCurrency();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-amber-500/20 bg-zinc-950/90 pt-[env(safe-area-inset-top,0px)] shadow-lg shadow-black/40 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <img
            src="/icon-192.png"
            alt="Kanakomo Beauté"
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl object-cover ring-1 ring-amber-500/40 shadow-lg shadow-orange-500/20 transition group-hover:scale-105"
          />
          <span className="text-base sm:text-lg font-bold tracking-tight text-white">
            Kanakomo<span className="text-amber-400">Beauté</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Currency Switcher (Desktop/Tablet) */}
          <select
            aria-label="Choisir la devise"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
            className="hidden sm:block h-10 rounded-xl border border-white/10 bg-zinc-900 px-2.5 text-xs font-semibold text-amber-300 focus:border-amber-500 focus:outline-none cursor-pointer"
          >
            <option value="XOF">FCFA</option>
            <option value="EUR">EUR €</option>
            <option value="USD">USD $</option>
          </select>

          <button
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Rechercher"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300 transition hover:border-white/20 hover:text-white cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          <NotificationBell />

          <Link
            href="/install"
            aria-label="Installer l'application"
            title="Installer l'App Android, Windows & iOS"
            className="hidden lg:inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
          >
            <Download className="h-4 w-4" />
            App
          </Link>

          <Link
            href="/chat"
            aria-label="Discussion WhatsApp"
            title="Discuter avec Mohamed Kanakomo"
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 transition hover:bg-emerald-500/20"
          >
            <MessageCircle className="h-4 w-4" />
          </Link>

          <Link
            href="/wishlist"
            aria-label="Mes favoris"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300 transition hover:border-white/20 hover:text-rose-400"
          >
            <Heart className="h-4 w-4" />
            {wishlistCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/20"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </Link>
          )}

          <Link
            href={userEmail ? "/account" : "/login"}
            aria-label={userEmail ? "Mon compte" : "Connexion"}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-2.5 sm:px-3 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:text-white"
          >
            <User className="h-4 w-4 text-zinc-400" />
            <span className="hidden sm:inline">
              {userEmail ? "Mon compte" : "Connexion"}
            </span>
          </Link>

          <button
            onClick={openCart}
            aria-label="Ouvrir le panier"
            className="relative inline-flex h-10 items-center gap-1.5 sm:gap-2 rounded-xl bg-orange-500 px-3 sm:px-3.5 text-sm font-semibold text-white transition hover:bg-orange-400 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Panier</span>
            {itemCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-950 px-1.5 text-xs font-bold text-orange-400">
                {itemCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300 md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-white/10 bg-zinc-950 px-4 py-3">
          <form
            onSubmit={handleSearch}
            className="mx-auto flex max-w-2xl items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher une pommade karité, sérum, parfum, savon noir..."
                className="w-full rounded-xl border border-white/10 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 cursor-pointer"
            >
              Rechercher
            </button>
          </form>
        </div>
      )}

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-zinc-950 px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-white/10" />
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Devise
              </span>
              <div className="inline-flex gap-1 rounded-lg border border-white/10 bg-zinc-900 p-1">
                {(["XOF", "EUR", "USD"] as SupportedCurrency[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      currency === code
                        ? "bg-amber-500 text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    {code === "XOF" ? "FCFA" : code === "EUR" ? "€" : "$"}
                  </button>
                ))}
              </div>
            </div>
            <Link
              href="/install"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-3 text-sm font-semibold text-amber-400 hover:bg-amber-500/10"
            >
              Installer l&apos;App (Android, iOS, Windows, Mac, Linux)
            </Link>
            <Link
              href="/chat"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-3 text-sm font-semibold text-emerald-400 hover:bg-emerald-500/10"
            >
              WhatsApp • Discuter avec Mohamed Kanakomo
            </Link>
            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
            >
              Mes favoris ({wishlistCount})
            </Link>
            <Link
              href={userEmail ? "/account" : "/login"}
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-3 text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
            >
              {userEmail ? "Mon compte & commandes" : "Connexion / Inscription"}
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-semibold text-orange-400 hover:bg-orange-500/10"
              >
                Espace Admin
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
