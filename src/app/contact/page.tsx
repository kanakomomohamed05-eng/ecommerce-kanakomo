import Link from "next/link";
import { MessageCircle, Mail, Phone, ShieldCheck } from "lucide-react";
import { getAuthContext } from "@/lib/supabase/server";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata = {
  title: "Contacter Mohamed Kanakomo — Kanakomo Beauté",
};

export default async function ContactPage() {
  const { user } = await getAuthContext();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Interaction Directe avec l&apos;Administrateur
        </span>
        <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">
          Contacter Mohamed Kanakomo
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          Une question sur une pommade, un soin visage, une commande en gros ou
          une livraison ? Écrivez ici ou lancez une discussion WhatsApp directe
          (texte, vocal & photo).
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-emerald-300">
              <MessageCircle className="h-5 w-5" />
              Discussion WhatsApp Directe
            </h2>
            <p className="mt-2 text-xs text-zinc-300">
              Réponse rapide par message texte, message vocal 🎤 et photo
              directement sur la plateforme.
            </p>
            <Link
              href="/chat"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00a884] px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Ouvrir la discussion WhatsApp →
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 space-y-3 text-sm text-zinc-300">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="break-all">kanakomomohamed05@gmail.com</span>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-amber-400 shrink-0" />
              <div className="flex flex-col gap-1">
                <a
                  href="tel:+22364272918"
                  className="hover:text-amber-300 transition"
                >
                  +223 64 27 29 18 (WhatsApp / Appel)
                </a>
                <a
                  href="tel:+22370553766"
                  className="hover:text-amber-300 transition"
                >
                  +223 70 55 37 66 (WhatsApp / Appel)
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <ContactForm
            user={
              user
                ? {
                    id: user.id,
                    name: user.user_metadata?.full_name || "",
                    email: user.email || "",
                    phone: user.user_metadata?.phone || "",
                  }
                : null
            }
          />
        </div>
      </div>
    </div>
  );
}
