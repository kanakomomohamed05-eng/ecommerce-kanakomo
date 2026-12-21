"use client";

import { useState } from "react";
import {
  Smartphone,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  Phone,
  ArrowRight,
  MessageCircle,
} from "lucide-react";
import { formatPrice } from "@/lib/format";

interface UnifiedPayPortalClientProps {
  orderNumber: string;
  channel: string;
  amount: number;
  currency: string;
}

const CHANNEL_META: Record<
  string,
  {
    name: string;
    badgeClass: string;
    ussdHint: string;
  }
> = {
  ORANGE_MONEY: {
    name: "Orange Money",
    badgeClass: "border-orange-500/40 bg-orange-500/15 text-orange-300",
    ussdHint: "Composez #144# ou ouvrez votre application Orange Money / Max it",
  },
  WAVE: {
    name: "Wave Mobile Money",
    badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    ussdHint: "Ouvrez votre application Wave et envoyez le montant exact",
  },
  MOBICASH: {
    name: "Mobicash / Moov Money",
    badgeClass: "border-teal-500/40 bg-teal-500/15 text-teal-300",
    ussdHint: "Composez *166# ou ouvrez votre application Moov Money / Mobicash",
  },
  STRIPE_CARD: {
    name: "Paiement Direct Sécurisé",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    ussdHint: "Réglez par transfert Mobile Money ou contactez Mohamed Kanakomo",
  },
};

export function UnifiedPayPortalClient({
  orderNumber,
  channel,
  amount,
  currency,
}: UnifiedPayPortalClientProps) {
  const meta = CHANNEL_META[channel] || CHANNEL_META.ORANGE_MONEY;
  const formattedAmount = formatPrice(amount, currency);

  const [copiedNum, setCopiedNum] = useState<string | null>(null);
  const [senderPhone, setSenderPhone] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copyNumber = async (num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedNum(num);
      setTimeout(() => setCopiedNum(null), 2200);
    } catch {
      // Ignore clipboard denial
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout/confirm-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          channel,
          transactionRef,
          senderPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de confirmer le paiement.");
        setSubmitting(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
      setSubmitting(false);
    }
  };

  const isWave = channel === "WAVE";
  const waveMerchantLink = process.env.NEXT_PUBLIC_WAVE_PAYMENT_LINK?.trim();
  const waveDeepLink =
    isWave && waveMerchantLink
      ? `${waveMerchantLink}${waveMerchantLink.includes("?") ? "&" : "?"}amount=${Math.round(amount)}`
      : null;

  const recipients = isWave
    ? [
        {
          raw: "70553766",
          intl: "+223 70 55 37 66",
          tag: "Numéro Wave Officiel • Mohamed Kanakomo",
          primary: true,
        },
      ]
    : [
        {
          raw: "70553766",
          intl: "+223 70 55 37 66",
          tag:
            channel === "ORANGE_MONEY"
              ? "Orange Money / Wave • Mohamed Kanakomo"
              : "Mohamed Kanakomo (Ligne 1)",
          primary: channel === "ORANGE_MONEY",
        },
        {
          raw: "64272918",
          intl: "+223 64 27 29 18",
          tag:
            channel === "MOBICASH"
              ? "Mobicash / Moov Money • Mohamed Kanakomo"
              : "Mohamed Kanakomo (Ligne 2)",
          primary: channel === "MOBICASH",
        },
      ];

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
      <div className="rounded-3xl border border-white/10 bg-zinc-900/80 p-5 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${meta.badgeClass}`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            {meta.name}
          </span>
          <span className="font-mono text-xs text-zinc-400">{orderNumber}</span>
        </div>

        <div
          className={`rounded-2xl border p-5 text-center ${
            isWave
              ? "border-sky-500/35 bg-sky-950/30"
              : "border-amber-500/25 bg-zinc-950/90"
          }`}
        >
          <p className="text-xs uppercase tracking-wider text-zinc-300">
            Montant exact à envoyer
          </p>
          <p
            className={`mt-1.5 text-3xl font-extrabold ${
              isWave ? "text-sky-300" : "text-amber-400"
            }`}
          >
            {formattedAmount}
          </p>
          <p className="mt-2 text-xs text-zinc-300">{meta.ussdHint}</p>

          {waveDeepLink && (
            <a
              href={waveDeepLink}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1dc4ff] px-5 py-3 text-xs font-extrabold text-zinc-950 shadow-lg hover:brightness-110"
            >
              Ouvrir directement l&apos;application Wave ({formattedAmount})
              <ArrowRight className="h-4 w-4" />
            </a>
          )}
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            {isWave
              ? "Compte Wave destinataire (Mohamed Kanakomo)"
              : "Numéros officiels Mohamed Kanakomo (Kanakomo Beauté)"}
          </p>

          {recipients.map((item) => (
            <div
              key={item.raw}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 ${
                item.primary
                  ? isWave
                    ? "border-sky-500/50 bg-sky-500/10"
                    : "border-amber-500/40 bg-amber-500/10"
                  : "border-white/10 bg-zinc-950"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span className="font-mono text-base font-extrabold text-white">
                    {item.intl}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-300">{item.tag}</p>
              </div>
              <button
                type="button"
                onClick={() => void copyNumber(item.raw)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
              >
                {copiedNum === item.raw ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Numéro copié ({item.raw})
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copier {item.raw}
                  </>
                )}
              </button>
            </div>
          ))}

          {isWave && (
            <ol className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 text-xs text-zinc-300 space-y-1.5 list-decimal list-inside">
              <li>
                Cliquez sur <strong>Copier 70553766</strong> ci-dessus.
              </li>
              <li>
                Ouvrez votre application <strong>Wave</strong> → appuyez sur{" "}
                <strong>Transfert</strong> → collez <strong>70 55 37 66</strong> et envoyez{" "}
                <strong className="text-sky-300">{formattedAmount}</strong>.
              </li>
              <li>
                Indiquez votre numéro Wave ci-dessous puis cliquez sur{" "}
                <strong>Valider ma commande</strong>.
              </li>
            </ol>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleConfirm} className="space-y-4 border-t border-white/10 pt-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Votre numéro {meta.name} utilisé *
            </label>
            <input
              type="tel"
              required
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="+223 70 00 00 00"
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Référence SMS / ID de transaction (optionnel)
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="Ex : MP261221.1420.A12345"
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-4 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="h-5 w-5" />
                J&apos;ai effectué le paiement — Valider ma commande
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="flex items-center justify-center pt-1">
          <a
            href={`https://wa.me/22364272918?text=${encodeURIComponent(`Bonjour Mohamed Kanakomo, je règle ma commande ${orderNumber} (${formattedAmount}) via ${meta.name}.`)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Besoin d&apos;aide ? Envoyer la capture sur WhatsApp (+223 64 27 29 18)
          </a>
        </div>
      </div>
    </div>
  );
}
