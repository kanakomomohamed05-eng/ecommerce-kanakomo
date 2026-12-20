"use client";

import { useState } from "react";
import Link from "next/link";
import { Send, Loader2, CheckCircle2, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface ContactFormProps {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
}

export function ContactForm({ user }: ContactFormProps) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [subject, setSubject] = useState("Conseil produit cosmétique / pommade");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);

    const supabase = createClient();
    const { error: insErr } = await supabase.from("shop_inquiries").insert({
      user_id: user?.id ?? null,
      customer_name: name.trim(),
      customer_email: email.trim().toLowerCase(),
      customer_phone: phone.trim() || null,
      subject: subject.trim(),
      message: message.trim(),
    });

    if (insErr) {
      setError("Impossible d'envoyer votre message. Réessayez.");
      setSending(false);
      return;
    }

    setSent(true);
    setMessage("");
    setSending(false);
  };

  if (sent) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
        <h2 className="mt-4 text-xl font-bold text-white">
          Message envoyé à Mohamed Kanakomo !
        </h2>
        <p className="mt-2 text-sm text-zinc-300">
          Votre demande a bien été transmise à l&apos;administrateur. Vous
          pouvez aussi poursuivre en direct sur notre espace WhatsApp.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-xl bg-[#00a884] px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" />
            Ouvrir WhatsApp Direct
          </Link>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="rounded-xl border border-white/15 bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 cursor-pointer"
          >
            Envoyer un autre message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 sm:p-8 space-y-4"
    >
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs text-zinc-400">
            Nom complet *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Votre nom"
            className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-zinc-400">Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
            className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs text-zinc-400">
            Téléphone / WhatsApp
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+223 70 00 00 00"
            className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-zinc-400">Sujet *</label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="Conseil produit cosmétique / pommade">
              Conseil produit cosmétique / pommade
            </option>
            <option value="Commande en gros / revendeur">
              Commande en gros / revendeur
            </option>
            <option value="Suivi de commande & livraison">
              Suivi de commande & livraison
            </option>
            <option value="Paiement FCFA / Mobile Money">
              Paiement FCFA / Mobile Money
            </option>
            <option value="Autre demande">Autre demande</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs text-zinc-400">
          Votre message à Mohamed Kanakomo *
        </label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Décrivez votre besoin, type de peau, produit recherché ou question..."
          className="w-full rounded-xl border border-white/10 bg-zinc-950 p-3.5 text-sm text-white focus:border-amber-500 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={sending}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
      >
        {sending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        Envoyer à l&apos;administrateur
      </button>
    </form>
  );
}
