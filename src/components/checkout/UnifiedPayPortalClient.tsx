"use client";

import { useState } from "react";
import {
  Smartphone,
  Copy,
  Check,
  Loader2,
  Phone,
  ArrowRight,
  MessageCircle,
  AlertTriangle,
  ExternalLink,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
    ussdHint:
      "Composez #144# ou ouvrez Max it / Orange Money et transférez le montant exact",
  },
  WAVE: {
    name: "Wave Mobile Money",
    badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    ussdHint:
      "Ouvrez votre application Wave → Transfert → envoyez le montant exact au 70 55 37 66",
  },
  MOBICASH: {
    name: "Mobicash / Moov Money",
    badgeClass: "border-teal-500/40 bg-teal-500/15 text-teal-300",
    ussdHint:
      "Composez *166# ou ouvrez Moov Money et transférez le montant exact au 64 27 29 18",
  },
  STRIPE_CARD: {
    name: "Paiement Direct Sécurisé",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    ussdHint:
      "Réglez par transfert Mobile Money ou contactez Mohamed Kanakomo",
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
  const isWave = channel === "WAVE";
  const isOrange = channel === "ORANGE_MONEY";
  const isMobicash = channel === "MOBICASH";

  const waveMerchantLink = process.env.NEXT_PUBLIC_WAVE_PAYMENT_LINK?.trim();
  const waveDeepLink =
    isWave && waveMerchantLink
      ? `${waveMerchantLink}${waveMerchantLink.includes("?") ? "&" : "?"}amount=${Math.round(amount)}`
      : null;

  const [copiedNum, setCopiedNum] = useState<string | null>(null);
  const [hasOpenedApp, setHasOpenedApp] = useState(false);
  const [confirmedDebited, setConfirmedDebited] = useState(false);
  const [senderPhone, setSenderPhone] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recipients = isWave
    ? [
        {
          raw: "70553766",
          intl: "+223 70 55 37 66",
          tag: "Compte Wave Officiel • Mohamed Kanakomo",
          primary: true,
        },
      ]
    : isMobicash
      ? [
          {
            raw: "64272918",
            intl: "+223 64 27 29 18",
            tag: "Compte Mobicash / Moov • Mohamed Kanakomo",
            primary: true,
          },
          {
            raw: "70553766",
            intl: "+223 70 55 37 66",
            tag: "Ligne secondaire • Mohamed Kanakomo",
            primary: false,
          },
        ]
      : [
          {
            raw: "70553766",
            intl: "+223 70 55 37 66",
            tag: "Compte Orange Money / Wave • Mohamed Kanakomo",
            primary: true,
          },
          {
            raw: "64272918",
            intl: "+223 64 27 29 18",
            tag: "Ligne Mobicash • Mohamed Kanakomo",
            primary: false,
          },
        ];

  const primaryPhoneRaw = recipients[0].raw;

  const copyNumber = async (num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedNum(num);
      setHasOpenedApp(true);
      setTimeout(() => setCopiedNum(null), 2500);
    } catch {
      setHasOpenedApp(true);
    }
  };

  const handleOpenMobileApp = async () => {
    await copyNumber(primaryPhoneRaw);
    if (typeof window === "undefined") return;

    if (waveDeepLink) {
      window.location.href = waveDeepLink;
      return;
    }

    const ua = navigator.userAgent || "";
    if (isWave) {
      if (/Android/i.test(ua)) {
        // Launch official Wave Personal Android app directly
        window.location.href =
          "intent://#Intent;scheme=wave;package=com.wave.personal;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.wave.personal;end";
      } else if (/iPhone|iPad|iPod/i.test(ua)) {
        window.location.href = "wave://";
      }
    } else if (isOrange) {
      window.location.href = "tel:%23144%23";
    } else if (isMobicash) {
      window.location.href = "tel:*166%23";
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanRef = transactionRef.trim();
    if (cleanRef.length < 5 && !receiptFile) {
      setError(
        `Vous devez d'abord envoyer ${formattedAmount} dans ${meta.name}, puis saisir l'ID de transaction du reçu (ou joindre la capture d'écran du reçu).`
      );
      return;
    }

    if (!confirmedDebited) {
      setError(
        `Veuillez cocher la case confirmant que ${formattedAmount} a bien été débité de votre compte ${meta.name}.`
      );
      return;
    }

    setSubmitting(true);

    try {
      let receiptImageUrl: string | null = null;

      if (receiptFile) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user && receiptFile.type.startsWith("image/")) {
          const cleanMime = (receiptFile.type || "image/jpeg")
            .split(";")[0]
            .trim();
          const ext =
            receiptFile.name.split(".").pop()?.toLowerCase() || "jpg";
          const path = `${user.id}/receipt-${orderNumber}-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("shop-chat-media")
            .upload(path, receiptFile, {
              contentType: cleanMime,
              upsert: true,
            });
          if (!upErr) {
            receiptImageUrl = supabase.storage
              .from("shop-chat-media")
              .getPublicUrl(path).data.publicUrl;
          }
        }
      }

      const res = await fetch("/api/checkout/confirm-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          channel,
          transactionRef: cleanRef,
          senderPhone: senderPhone.trim(),
          receiptImageUrl,
          confirmedDebited,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible d'envoyer la preuve de transfert.");
        setSubmitting(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <div className="rounded-3xl border border-white/10 bg-zinc-900/85 p-5 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${meta.badgeClass}`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            {meta.name}
          </span>
          <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold text-amber-300">
            ⏳ NON PAYÉE — EN ATTENTE DE TRANSFERT
          </span>
        </div>

        {/* Important anti-confusion warning */}
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-bold text-amber-300">
              Important : l&apos;argent n&apos;est PAS prélevé automatiquement !
            </p>
            <p>
              Vous devez <strong>d&apos;abord effectuer le transfert de {formattedAmount}</strong> dans votre application{" "}
              <strong>{meta.name}</strong> vers le numéro ci-dessous, puis entrer la référence du reçu pour que Mohamed Kanakomo valide votre paiement.
            </p>
          </div>
        </div>

        {/* Step 1: Send the money */}
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            isWave
              ? "border-sky-500/40 bg-sky-950/25"
              : "border-amber-500/25 bg-zinc-950/90"
          }`}
        >
          <div className="text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Étape 1 sur 2 — Envoyez ce montant exact
            </p>
            <p
              className={`mt-1 text-3xl font-extrabold ${
                isWave ? "text-sky-300" : "text-amber-400"
              }`}
            >
              {formattedAmount}
            </p>
            <p className="mt-1 text-xs text-zinc-300">
              Commande <span className="font-mono font-bold">{orderNumber}</span>
            </p>
          </div>

          <div className="space-y-2">
            {recipients.map((item) => (
              <div
                key={item.raw}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 ${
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
                      Copié ({item.raw})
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
          </div>

          <button
            type="button"
            onClick={() => void handleOpenMobileApp()}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-xs sm:text-sm font-extrabold shadow-lg transition hover:brightness-110 cursor-pointer ${
              isWave
                ? "bg-[#1dc4ff] text-zinc-950"
                : isOrange
                  ? "bg-orange-500 text-white"
                  : "bg-teal-500 text-zinc-950"
            }`}
          >
            <ExternalLink className="h-4 w-4" />
            {isWave
              ? `1. Copier ${primaryPhoneRaw} & Ouvrir l'application Wave`
              : isOrange
                ? `1. Copier ${primaryPhoneRaw} & Composer #144# Orange Money`
                : `1. Copier ${primaryPhoneRaw} & Composer *166# Mobicash`}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-200">
            {error}
          </div>
        )}

        {/* Step 2: Mandatory proof of transfer */}
        <form
          onSubmit={handleConfirm}
          className="space-y-4 rounded-2xl border border-white/10 bg-zinc-950/70 p-4 sm:p-5"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Étape 2 sur 2 — Envoyez la preuve de votre transfert
          </p>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Votre numéro {meta.name} qui a envoyé l&apos;argent *
            </label>
            <input
              type="tel"
              required
              minLength={8}
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="Ex : +223 76 12 34 56"
              className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              ID / Référence de la transaction dans votre reçu {meta.name} *
            </label>
            <input
              type="text"
              required={!receiptFile}
              minLength={5}
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder={
                isWave
                  ? "Ex : T261221... (copiez l'ID du reçu dans Wave)"
                  : "Ex : MP261221.1420.A12345 (dans le SMS)"
              }
              className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-zinc-400">
              Dans Wave : cliquez sur le transfert envoyé → copiez{" "}
              <strong>ID de la transaction</strong>.
            </p>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
              <Upload className="h-3.5 w-3.5 text-sky-400" />
              Capture d&apos;écran du reçu {meta.name} (recommandé)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-white/10 bg-zinc-900 p-2 text-xs text-zinc-300"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-zinc-900/80 p-3 text-xs text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedDebited}
              onChange={(e) => setConfirmedDebited(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-emerald-500 shrink-0"
            />
            <span>
              Je confirme que <strong>{formattedAmount}</strong> a réellement été{" "}
              <strong>débité de mon compte {meta.name}</strong> vers le{" "}
              <strong>+223 {primaryPhoneRaw}</strong>. Je comprends que ma commande ne sera marquée « Payée » qu&apos;après réception effective par Mohamed Kanakomo.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || !confirmedDebited}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4 text-sm font-bold text-zinc-950 shadow-lg transition hover:brightness-110 disabled:opacity-40 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                {hasOpenedApp ? "2. " : ""}Envoyer ma référence pour vérification par l&apos;Admin
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="flex items-center justify-center pt-1">
          <a
            href={`https://wa.me/22370553766?text=${encodeURIComponent(`Bonjour Mohamed Kanakomo, voici mon paiement ${meta.name} pour la commande ${orderNumber} (${formattedAmount}).`)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline text-center"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            Envoyer aussi la capture directement sur WhatsApp (+223 70 55 37 66)
          </a>
        </div>
      </div>
    </div>
  );
}
