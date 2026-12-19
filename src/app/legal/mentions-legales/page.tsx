export const metadata = {
  title: "Mentions Légales — VoltTech",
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
            VoltTech High-Tech & Télécom SAS
            <br />
            10 Avenue des Innovations, 75008 Paris, France
            <br />
            SIRET : 912 345 678 00019 — RCS Paris
            <br />
            Email : support@volttech.fr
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
            VoltTech sont protégés par le droit de la propriété intellectuelle.
          </p>
        </section>
      </div>
    </div>
  );
}
