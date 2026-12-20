import type { OrderStatus, SupportedCurrency } from "@/types/shop";

export const CURRENCIES: Record<
  SupportedCurrency,
  {
    code: SupportedCurrency;
    symbol: string;
    shortLabel: string;
    rateFromEur: number;
    zeroDecimal: boolean;
  }
> = {
  XOF: {
    code: "XOF",
    symbol: "F CFA",
    shortLabel: "FCFA",
    rateFromEur: 655.957,
    zeroDecimal: true,
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    shortLabel: "EUR €",
    rateFromEur: 1,
    zeroDecimal: false,
  },
  USD: {
    code: "USD",
    symbol: "$",
    shortLabel: "USD $",
    rateFromEur: 1.08,
    zeroDecimal: false,
  },
};

/**
 * Converts a base price stored in EUR cents into Stripe's smallest unit
 * for the target currency (whole Francs for XOF zero-decimal, cents for EUR/USD).
 */
export function convertEurCentsToUnitAmount(
  eurCents: number,
  currency: SupportedCurrency
): number {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.EUR;
  if (cfg.zeroDecimal) {
    return Math.round((eurCents / 100) * cfg.rateFromEur);
  }
  return Math.round(eurCents * cfg.rateFromEur);
}

/**
 * Formats an amount already in the target currency's smallest unit
 * (whole Francs for XOF, cents for EUR/USD).
 */
export function formatPrice(amount: number, currency = "EUR"): string {
  const upper = currency.toUpperCase();
  if (upper === "XOF") {
    const formatted = new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
    return `${formatted} F CFA`;
  }
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: upper,
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

/**
 * Converts a base EUR-cents price to the selected display currency and formats it.
 */
export function formatFromEurCents(
  eurCents: number,
  currency: SupportedCurrency
): string {
  const unitAmount = convertEurCentsToUnitAmount(eurCents, currency);
  return formatPrice(unitAmount, currency);
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateStr));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function discountPercent(
  priceCents: number,
  compareAtCents: number | null
): number | null {
  if (!compareAtCents || compareAtCents <= priceCents) return null;
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100);
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "En attente",
    className: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  },
  paid: {
    label: "Payée",
    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
  processing: {
    label: "Préparation",
    className: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  },
  shipped: {
    label: "Expédiée",
    className: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
  },
  delivered: {
    label: "Livrée",
    className: "bg-teal-500/15 text-teal-400 border-teal-500/30",
  },
  cancelled: {
    label: "Annulée",
    className: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  },
};

export const FREE_SHIPPING_THRESHOLD_CENTS = 5000; // 50 EUR (~32 800 F CFA / 54 $)
export const STANDARD_SHIPPING_CENTS = 490; // 4,90 EUR (~3 215 F CFA / 5,30 $)
