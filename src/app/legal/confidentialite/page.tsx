import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Politique de Confidentialité",
  description:
    "Politique de confidentialité et protection des données personnelles (RGPD) de Kanakomo Beauté.",
  alternates: {
    canonical: "/legal/confidentialite",
  },
};

export default function ConfidentialitePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
        Protection des données (RGPD)
      </p>
      <h1 className="mt-2 text-3xl font-bold text-white">
        Politique de Confidentialité
      </h1>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-300">
        <section>
          <h2 className="text-base font-semibold text-white">
            1. Données collectées
          </h2>
          <p className="mt-2">
            Nous collectons uniquement les données nécessaires à la création de
            votre compte, au traitement de vos commandes et à la livraison (nom,
            email, adresse postale, téléphone). Aucune donnée bancaire n&apos;est
            stockée sur nos serveurs : les paiements sont traités exclusivement
            par Stripe (certifié PCI-DSS niveau 1).
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white">
            2. Sécurité & Conservation
          </h2>
          <p className="mt-2">
            Vos données sont hébergées en Europe avec contrôle d&apos;accès par
            ligne (Row-Level Security) et chiffrement en transit (TLS).
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white">3. Vos droits</h2>
          <p className="mt-2">
            Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de
            rectification et de suppression de vos données personnelles en nous
            écrivant à kanakomomohamed05@gmail.com.
          </p>
        </section>
      </div>
    </div>
  );
}
