import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentions Légales",
  description:
    "Mentions légales de la boutique en ligne Kanakomo Beauté & Divers : éditeur, coordonnées, hébergement et propriété intellectuelle.",
  alternates: {
    canonical: "/legal/mentions-legales",
  },
};

export default function MentionsLegalesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
        Informations légales
      </p>
      <h1 className="mt-2 text-3xl font-bold text-white">Mentions Légales</h1>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-300">
        <section>
          <h2 className="text-base font-semibold text-white">Éditeur du site</h2>
          <p className="mt-2">
            Kanakomo Beauté & Divers
            <br />
            Boutique en ligne de cosmétiques, pommades naturelles et produits divers
            <br />
            Email : kanakomomohamed05@gmail.com
            <br />
            Téléphone / WhatsApp : +223 64 27 29 18 / +223 70 55 37 66
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white">Hébergement</h2>
          <p className="mt-2">
            L&apos;application web est hébergée sur Vercel Inc. et les données
            applicatives sont stockées sur Supabase (infrastructure européenne
            AWS eu-west-1).
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white">
            Propriété intellectuelle
          </h2>
          <p className="mt-2">
            Tous les éléments graphiques, textes et logos présents sur le site
            Kanakomo Beauté sont protégés par le droit de la propriété intellectuelle.
          </p>
        </section>
      </div>
    </div>
  );
}
