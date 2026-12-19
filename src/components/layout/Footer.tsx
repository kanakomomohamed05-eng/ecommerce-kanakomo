import Link from "next/link";
import { Zap, ShieldCheck, Truck, Headphones } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 border-b border-white/10 pb-10 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-400">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Livraison Express 24/48h
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Offerte dès 150 € d&apos;achat partout en France métropolitaine.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Paiement 100% Sécurisé Stripe
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                CB, Apple Pay, Google Pay et protection 3D Secure.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-400">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Garantie 2 ans & Support 7j/7
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Experts High-Tech & Télécom disponibles pour vous accompagner.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-8 py-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white">
                <Zap className="h-4 w-4 fill-current" />
              </span>
              <span className="text-base font-bold text-white">
                Volt<span className="text-orange-500">Tech</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-zinc-400">
              Votre boutique spécialisée High-Tech & Télécom : smartphones 5G,
              audio haute fidélité, montres connectées, tablettes et équipements
              fibre Wi-Fi 7.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Boutique
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/products?category=smartphones" className="hover:text-white">
                  Smartphones 5G
                </Link>
              </li>
              <li>
                <Link href="/products?category=audio" className="hover:text-white">
                  Audio & Casques
                </Link>
              </li>
              <li>
                <Link href="/products?category=montres-connectees" className="hover:text-white">
                  Montres Connectées
                </Link>
              </li>
              <li>
                <Link href="/products?category=tablettes-pc" className="hover:text-white">
                  Tablettes & PC
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Mon Espace
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/account" className="hover:text-white">
                  Suivre mes commandes
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-white">
                  Mes favoris
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white">
                  Mon panier
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white">
                  Administration
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>© {new Date().getFullYear()} VoltTech Store. Tous droits réservés.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/legal/cgv" className="hover:text-zinc-300">
              CGV
            </Link>
            <Link href="/legal/mentions-legales" className="hover:text-zinc-300">
              Mentions légales
            </Link>
            <Link href="/legal/confidentialite" className="hover:text-zinc-300">
              Confidentialité
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
