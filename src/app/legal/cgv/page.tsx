export const metadata = {
  title: "Conditions Générales de Vente (CGV) — VoltTech",
};

export default function CGVPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
        Informations légales
      </p>
      <h1 className="mt-2 text-3xl font-bold text-white">
        Conditions Générales de Vente
      </h1>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-300">
        <section>
          <h2 className="text-base font-semibold text-white">1. Objet</h2>
          <p className="mt-2">
            Les présentes Conditions Générales de Vente régissent l&apos;ensemble
            des commandes passées sur la boutique en ligne VoltTech pour
            l&apos;achat de produits High-Tech, smartphones, accessoires et
            équipements télécom.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white">
            2. Prix et paiement
          </h2>
          <p className="mt-2">
            Les prix sont indiqués en euros toutes taxes comprises (TTC, TVA
            française de 20% incluse). Le paiement s&apos;effectue en ligne de
            manière sécurisée via Stripe (carte bancaire, Apple Pay, Google
            Pay).
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white">3. Livraison</h2>
          <p className="mt-2">
            Les commandes sont expédiées sous 24 à 48 heures ouvrées. La
            livraison express est offerte dès 150 € d&apos;achat en France
            métropolitaine (9,90 € en dessous). Un numéro de suivi est mis à
            disposition dans votre espace client.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-white">
            4. Droit de rétractation & Garanties
          </h2>
          <p className="mt-2">
            Vous disposez d&apos;un délai de 30 jours à compter de la réception
            de votre colis pour retourner un produit neuf dans son emballage
            d&apos;origine. Tous nos produits bénéficient de la garantie légale
            de conformité de 2 ans.
          </p>
        </section>
      </div>
    </div>
  );
}
