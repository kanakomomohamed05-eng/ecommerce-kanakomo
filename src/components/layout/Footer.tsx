import Link from "next/link";
import { ShieldCheck, Truck, Headphones } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 border-b border-white/10 pb-10 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Livraison Rapide 24/48h
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Offerte dès 50 € d&apos;achat avec suivi de colis en temps réel.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Cartes Bancaires & Prépayées
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Visa, Mastercard, CB, cartes prépayées et Apple Pay sécurisés par Stripe.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Produits Authentiques & Support 7j/7
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Cosmétiques, pommades naturelles et articles divers sélectionnés avec soin.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-8 py-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src="/icon-192.png"
                alt="Kanakomo Beauté"
                width={32}
                height={32}
                className="h-8 w-8 rounded-xl object-cover ring-1 ring-amber-500/40"
              />
              <span className="text-base font-bold text-white">
                Kanakomo<span className="text-amber-400">Beauté</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-zinc-400">
              Votre boutique moderne dédiée aux pommades naturelles, soins
              cosmétiques visage & cheveux, parfums raffinés et articles divers
              de bien-être au quotidien.
            </p>
            <p className="mt-3 text-xs text-zinc-400">
              Tél / WhatsApp :{" "}
              <a href="tel:+22364272918" className="text-amber-400 hover:underline">
                +223 64 27 29 18
              </a>{" "}
              /{" "}
              <a href="tel:+22370553766" className="text-amber-400 hover:underline">
                +223 70 55 37 66
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Rayons
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-zinc-400">
              <li>
                <Link href="/products?category=pommades-baumes" className="hover:text-white">
                  Pommades & Baumes
                </Link>
              </li>
              <li>
                <Link href="/products?category=soins-visage" className="hover:text-white">
                  Soins Visage & Sérums
                </Link>
              </li>
              <li>
                <Link href="/products?category=cheveux-huiles" className="hover:text-white">
                  Cheveux & Huiles
                </Link>
              </li>
              <li>
                <Link href="/products?category=parfums-brumes" className="hover:text-white">
                  Parfums & Brumes
                </Link>
              </li>
              <li>
                <Link href="/products?category=divers-bien-etre" className="hover:text-white">
                  Divers & Bien-être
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
                <Link href="/register" className="hover:text-white">
                  Créer un compte
                </Link>
              </li>
              <li>
                <Link href="/install" className="font-medium text-amber-400 hover:text-amber-300">
                  Installer l&apos;App (Android / iOS / Windows / Mac / Linux)
                </Link>
              </li>
              <li>
                <Link href="/guides" className="hover:text-white">
                  Guides Beauté & Conseils
                </Link>
              </li>
              <li>
                <Link href="/publicite" className="font-medium text-amber-400 hover:text-amber-300">
                  Publicité Officielle &amp; Démo Vidéo (20 morceaux)
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white">
                  Contacter Mohamed Kanakomo
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Kanakomo Beauté & Divers. Tous droits réservés.</p>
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
