"use client";

import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    isOpen,
    subtotalCents,
    shippingCents,
    totalCents,
    closeCart,
    updateQuantity,
    removeItem,
  } = useCart();
  const { formatEur } = useCurrency();

  if (!isOpen) return null;

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents
  );
  const progressPct = Math.min(
    100,
    Math.round((subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-dvh w-full max-w-md flex-col border-l border-white/10 bg-zinc-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-orange-500" />
            <h2 className="text-base font-semibold text-white">Votre panier</h2>
          </div>
          <button
            onClick={closeCart}
            aria-label="Fermer le panier"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping bar */}
        {items.length > 0 && (
          <div className="border-b border-white/10 bg-zinc-900/60 px-6 py-3">
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <Truck className="h-4 w-4 text-orange-400" />
              {remainingForFreeShipping === 0 ? (
                <span className="font-medium text-emerald-400">
                  Livraison express offerte débloquée !
                </span>
              ) : (
                <span>
                  Plus que{" "}
                  <strong className="text-white">
                    {formatEur(remainingForFreeShipping)}
                  </strong>{" "}
                  pour la livraison gratuite
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-600">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="mt-4 text-base font-semibold text-white">
                Votre panier est vide
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                Ajoutez des pommades, soins cosmétiques ou articles divers pour commencer.
              </p>
              <Link
                href="/products"
                onClick={closeCart}
                className="mt-6 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400"
              >
                Découvrir le catalogue
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/10">
              {items.map((item) => (
                <li key={item.cartKey} className="flex gap-4 py-4">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-900"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-zinc-500">{item.brand}</p>
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeCart}
                          className="text-sm font-medium text-white hover:text-orange-400 line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        {item.variantLabel && (
                          <p className="mt-0.5 text-xs text-orange-400">
                            {item.variantLabel}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => removeItem(item.cartKey)}
                        aria-label="Supprimer"
                        className="text-zinc-500 transition hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-white/10 bg-zinc-900">
                        <button
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity - 1)
                          }
                          className="px-2 py-1 text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-7 text-center text-xs font-semibold text-white">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.maxStock}
                          className="px-2 py-1 text-zinc-400 hover:text-white disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-sm font-semibold text-white">
                        {formatEur(item.priceCents * item.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Summary */}
        {items.length > 0 && (
          <div className="border-t border-white/10 bg-zinc-900/70 px-6 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Sous-total</span>
                <span className="text-zinc-200">{formatEur(subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Livraison</span>
                <span className="text-zinc-200">
                  {shippingCents === 0 ? "Offerte" : formatEur(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-white">
                <span>Total TTC</span>
                <span>{formatEur(totalCents)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeCart}
                className="flex items-center justify-center rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
              >
                Voir le panier
              </Link>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-400"
              >
                Commander
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
