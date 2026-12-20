"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Loader2,
  Lock,
  AlertTriangle,
  ShoppingBag,
  ArrowLeft,
  Tag,
  X,
  Smartphone,
  Banknote,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import type { SupportedCurrency } from "@/types/shop";

interface CheckoutClientProps {
  stripeConfigured: boolean;
  mobileMoneyConfigured: boolean;
  user: {
    id: string;
    email: string;
    name: string;
    phone?: string;
  } | null;
}

type PaymentChoice =
  | "CASH_ON_DELIVERY"
  | "STRIPE_CARD"
  | "ORANGE_MONEY"
  | "WAVE"
  | "MOBICASH";

export function CheckoutClient({
  stripeConfigured,
  mobileMoneyConfigured,
  user,
}: CheckoutClientProps) {
  const { items, subtotalCents, shippingCents, totalCents } = useCart();
  const { currency, setCurrency, formatEur } = useCurrency();

  const [paymentChoice, setPaymentChoice] =
    useState<PaymentChoice>("CASH_ON_DELIVERY");
  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("1000");
  const [country, setCountry] = useState("Mali");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Promo code state
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountCents: number;
    label: string;
  } | null>(null);

  const discountCents = appliedCoupon?.discountCents ?? 0;
  const finalTotalCents = Math.max(0, totalCents - discountCents);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    setCouponError(null);

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalCents }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponError(data.error || "Code promo invalide.");
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon({
          code: data.code,
          discountCents: data.discountCents,
          label: data.label,
        });
        setCouponInput("");
      }
    } catch {
      setCouponError("Erreur lors de la vérification du code.");
    } finally {
      setCouponLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-zinc-600" />
        <h1 className="mt-4 text-2xl font-bold text-white">
          Votre panier est vide
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Ajoutez au moins un article avant de passer commande.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400"
        >
          Retour au catalogue
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const isCod = paymentChoice === "CASH_ON_DELIVERY";
      const isMobileMoney =
        paymentChoice === "ORANGE_MONEY" ||
        paymentChoice === "WAVE" ||
        paymentChoice === "MOBICASH";
      const endpoint = isCod
        ? "/api/checkout/cod"
        : isMobileMoney
          ? "/api/checkout/mobile-money"
          : "/api/checkout";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: isMobileMoney ? paymentChoice : undefined,
          customerName,
          customerEmail,
          customerPhone,
          currency: isMobileMoney ? "XOF" : currency,
          shippingAddress: {
            line1,
            line2,
            city,
            postal_code: postalCode,
            country,
          },
          couponCode: appliedCoupon?.code ?? null,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId ?? null,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Une erreur est survenue lors du paiement.");
        setLoading(false);
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        setError("URL de redirection Stripe manquante.");
        setLoading(false);
      }
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-clip px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href="/cart"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Retour au panier
      </Link>

      <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
        Finaliser la commande
      </h1>

      {!stripeConfigured && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-300">
              Clés API Stripe non configurées
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/90">
              Pour activer le paiement Stripe réel, renseignez{" "}
              <code className="rounded bg-black/40 px-1.5 py-0.5">
                STRIPE_SECRET_KEY
              </code>
              ,{" "}
              <code className="rounded bg-black/40 px-1.5 py-0.5">
                NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
              </code>{" "}
              et{" "}
              <code className="rounded bg-black/40 px-1.5 py-0.5">
                STRIPE_WEBHOOK_SECRET
              </code>{" "}
              dans votre fichier{" "}
              <code className="rounded bg-black/40 px-1.5 py-0.5">
                .env.local
              </code>
              , puis redémarrez le serveur Next.js.
            </p>
          </div>
        </div>
      )}

      {!user && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-zinc-900/60 px-5 py-4 text-sm text-zinc-300 flex flex-wrap items-center justify-between gap-3">
          <span>
            Connectez-vous pour retrouver automatiquement cette commande dans
            votre espace client.
          </span>
          <Link
            href="/login?next=/checkout"
            className="rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-1.5 text-xs font-semibold text-orange-300 hover:bg-orange-500/20"
          >
            Se connecter
          </Link>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:gap-10 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="min-w-0 lg:col-span-7 space-y-5 sm:space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300 break-words">
              {error}
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">
              Coordonnées de contact
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Camille Laurent"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="camille@exemple.fr"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Téléphone (pour le livreur)
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+33 6 12 34 56 78"
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">
              Adresse de livraison
            </h2>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Adresse *
              </label>
              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="12 rue de la République"
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Complément d&apos;adresse (bâtiment, étage...)
              </label>
              <input
                type="text"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                placeholder="Appartement 4B"
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Code postal *
                </label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="75001"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Ville *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Paris"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Pays *
                </label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">
              Moyen de paiement
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  {
                    id: "CASH_ON_DELIVERY",
                    label: "Paiement à la livraison",
                    sub: "Cash au livreur (sans carte)",
                    accent: "border-emerald-500 bg-emerald-500/15 text-emerald-300",
                  },
                  {
                    id: "STRIPE_CARD",
                    label: "Carte / Prépayée",
                    sub: "Visa, Mastercard, CB",
                    accent: "border-amber-500 bg-amber-500/15 text-amber-300",
                  },
                  {
                    id: "ORANGE_MONEY",
                    label: "Orange Money",
                    sub: "Mobile Money FCFA",
                    accent: "border-orange-500 bg-orange-500/15 text-orange-300",
                  },
                  {
                    id: "WAVE",
                    label: "Wave",
                    sub: "Mobile Money FCFA",
                    accent: "border-sky-500 bg-sky-500/15 text-sky-300",
                  },
                  {
                    id: "MOBICASH",
                    label: "Mobicash",
                    sub: "Moov Money FCFA",
                    accent: "border-teal-500 bg-teal-500/15 text-teal-300",
                  },
                ] as Array<{
                  id: PaymentChoice;
                  label: string;
                  sub: string;
                  accent: string;
                }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPaymentChoice(m.id);
                    if (
                      m.id === "ORANGE_MONEY" ||
                      m.id === "WAVE" ||
                      m.id === "MOBICASH"
                    ) {
                      setCurrency("XOF");
                    }
                  }}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                    paymentChoice === m.id
                      ? m.accent
                      : "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-white"
                  }`}
                >
                  <span className="text-xs font-bold">{m.label}</span>
                  <span className="mt-0.5 text-[10px] opacity-75">{m.sub}</span>
                </button>
              ))}
            </div>

            {(paymentChoice === "ORANGE_MONEY" ||
              paymentChoice === "WAVE" ||
              paymentChoice === "MOBICASH") &&
              !mobileMoneyConfigured && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 break-words">
                  Pour activer <strong>Orange Money, Wave & Mobicash</strong> avec une seule API, ajoutez{" "}
                  <code className="rounded bg-black/40 px-1">CINETPAY_API_KEY</code> et{" "}
                  <code className="rounded bg-black/40 px-1">CINETPAY_SITE_ID</code> dans vos variables d&apos;environnement Vercel / <code>.env.local</code>.
                </div>
              )}

            {(paymentChoice === "STRIPE_CARD" ||
              paymentChoice === "CASH_ON_DELIVERY") && (
              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <p className="text-xs text-zinc-400">
                  Devise de règlement :
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
                  {(
                    [
                      { code: "XOF", label: "Franc CFA (F CFA)" },
                      { code: "EUR", label: "Euro (€)" },
                      { code: "USD", label: "Dollar ($)" },
                    ] as Array<{ code: SupportedCurrency; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setCurrency(opt.code)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                        currency === opt.code
                          ? "border-amber-500 bg-amber-500/15 text-amber-300"
                          : "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              (paymentChoice === "STRIPE_CARD" && !stripeConfigured) ||
              ((paymentChoice === "ORANGE_MONEY" ||
                paymentChoice === "WAVE" ||
                paymentChoice === "MOBICASH") &&
                !mobileMoneyConfigured)
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : paymentChoice === "CASH_ON_DELIVERY" ? (
              <>
                <Banknote className="h-5 w-5" />
                Confirmer ({formatEur(finalTotalCents)} à la livraison)
              </>
            ) : paymentChoice === "STRIPE_CARD" ? (
              <>
                <CreditCard className="h-5 w-5" />
                Payer {formatEur(finalTotalCents)} par Carte (Stripe)
              </>
            ) : (
              <>
                <Smartphone className="h-5 w-5" />
                Payer {formatEur(finalTotalCents)} via{" "}
                {paymentChoice === "ORANGE_MONEY"
                  ? "Orange Money"
                  : paymentChoice === "WAVE"
                    ? "Wave"
                    : "Mobicash"}
              </>
            )}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 text-center">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Cartes bancaires (Visa, Mastercard, CB), cartes prépayées & Apple Pay via Stripe
          </p>
        </form>

        {/* Order Summary */}
        <aside className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-24 rounded-2xl border border-white/10 bg-zinc-900/70 p-4 sm:p-6">
            <h2 className="text-base font-semibold text-white">
              Votre commande ({items.length})
            </h2>

            <ul className="mt-4 divide-y divide-white/10">
              {items.map((item) => (
                <li
                  key={item.cartKey}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-12 w-12 rounded-lg object-cover border border-white/10"
                    />
                    <div>
                      <p className="font-medium text-white line-clamp-1">
                        {item.name}
                      </p>
                      {item.variantLabel && (
                        <p className="text-xs text-orange-400">
                          {item.variantLabel}
                        </p>
                      )}
                      <p className="text-xs text-zinc-400">
                        Qté : {item.quantity}
                      </p>
                    </div>
                  </div>
                  <p className="font-medium text-zinc-200">
                    {formatEur(item.priceCents * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            {/* Promo Code Box */}
            <div className="mt-4 border-t border-white/10 pt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <Tag className="h-3.5 w-3.5 text-orange-400" />
                Code promo (ex. BIENVENUE10)
              </label>
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
                  <span>
                    Code <strong>{appliedCoupon.code}</strong> ({appliedCoupon.label}) appliqué
                  </span>
                  <button
                    type="button"
                    onClick={() => setAppliedCoupon(null)}
                    className="text-emerald-300 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="BIENVENUE10"
                    className="flex-1 rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs uppercase text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={couponLoading || !couponInput.trim()}
                    onClick={handleApplyCoupon}
                    className="rounded-xl border border-white/15 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50 cursor-pointer"
                  >
                    {couponLoading ? "..." : "Appliquer"}
                  </button>
                </div>
              )}
              {couponError && (
                <p className="mt-1.5 text-xs text-rose-400">{couponError}</p>
              )}
            </div>

            <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Sous-total</span>
                <span className="text-white">{formatEur(subtotalCents)}</span>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Remise ({appliedCoupon?.code})</span>
                  <span>-{formatEur(discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-400">
                <span>Livraison express</span>
                <span className="text-white">
                  {shippingCents === 0 ? "Offerte" : formatEur(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
                <span>Total TTC</span>
                <span>{formatEur(finalTotalCents)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
