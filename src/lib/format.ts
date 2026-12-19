import type { OrderStatus } from "@/types/shop";

export function formatPrice(cents: number, currency = "EUR"): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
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

export function discountPercent(priceCents: number, compareAtCents: number | null): number | null {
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

export const FREE_SHIPPING_THRESHOLD_CENTS = 15000; // 150 EUR
export const STANDARD_SHIPPING_CENTS = 990; // 9,90 EUR
