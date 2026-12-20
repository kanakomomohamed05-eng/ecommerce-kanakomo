"use client";

import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ShieldCheck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/format";

export default function CartPage() {
  const {
    items,
    subtotalCents,
    shippingCents,
    totalCents,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { formatEur } = useCurrency();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-zinc-900 text-zinc-600 border border-white/10">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">
          Votre panier est vide
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Explorez nos pommades naturelles, soins visage & cheveux, parfums et produits divers.
        </p>
        <Link
          href="/products"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-400"
        >
          Parcourir le catalogue
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between border-b border-white/10 pb-6">
        <h1 className="text-3xl font-bold text-white">Votre panier</h1>
        <button
          onClick={clearCart}
          className="text-xs font-medium text-zinc-400 hover:text-rose-400 cursor-pointer"
        >
          Vider le panier
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8 space-y-4">
          {items.map((item) => (
            <div
              key={item.cartKey}
              className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-zinc-900/60 p-5 sm:flex-row sm:items-center"
            >
              <Link
                href={`/products/${item.slug}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-950"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
                  {item.brand}
                </p>
                <Link
                  href={`/products/${item.slug}`}
                  className="mt-0.5 block text-base font-semibold text-white hover:text-orange-400"
                >
                  {item.name}
                </Link>
                {item.variantLabel && (
                  <p className="mt-0.5 text-xs font-medium text-orange-400">
                    {item.variantLabel}
                  </p>
                )}
                <p className="mt-1 text-sm text-zinc-400">
                  {formatEur(item.priceCents)} / unité
                </p>
              </div>

              <div className="flex items-center justify-between gap-6 sm:justify-end">
                <div className="inline-flex items-center rounded-xl border border-white/10 bg-zinc-950">
                  <button
                    onClick={() =>
                      updateQuantity(item.cartKey, item.quantity - 1)
                    }
                    className="px-3 py-2 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-semibold text-white">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() =>
                      updateQuantity(item.cartKey, item.quantity + 1)
                    }
                    disabled={item.quantity >= item.maxStock}
                    className="px-3 py-2 text-zinc-400 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <p className="min-w-24 text-right text-base font-bold text-white">
                  {formatEur(item.priceCents * item.quantity)}
                </p>

                <button
                  onClick={() => removeItem(item.cartKey)}
                  aria-label="Supprimer"
                  className="rounded-lg p-2 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="min-w-0 lg:col-span-4">
          <div className="lg:sticky lg:top-24 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 sm:p-6 space-y-5">
            <h2 className="text-lg font-bold text-white">Récapitulatif</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Sous-total</span>
                <span className="text-white">{formatEur(subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Livraison express</span>
                <span className="text-white">
                  {shippingCents === 0 ? "Offerte" : formatEur(shippingCents)}
                </span>
              </div>
              {subtotalCents < FREE_SHIPPING_THRESHOLD_CENTS && (
                <p className="text-xs text-orange-400">
                  Ajoutez{" "}
                  {formatEur(FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents)}{" "}
                  pour bénéficier de la livraison gratuite.
                </p>
              )}
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
                <span>Total TTC</span>
                <span>{formatEur(totalCents)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-orange-400"
            >
              Passer au paiement Stripe
              <ArrowRight className="h-4 w-4" />
            </Link>

            <div className="flex items-center justify-center gap-2 text-xs text-zinc-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Cartes bancaires & prépayées sécurisées (Stripe)
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
