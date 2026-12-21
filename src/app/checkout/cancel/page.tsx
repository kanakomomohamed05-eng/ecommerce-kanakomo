import Link from "next/link";
import { XCircle, ArrowLeft, ShoppingBag } from "lucide-react";

export const metadata = {
  title: "Paiement annulé — Kanakomo Beauté",
};

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
        <XCircle className="h-10 w-10" />
      </div>
      <h1 className="mt-6 text-2xl font-bold text-white">
        Paiement annulé
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        Aucun montant n&apos;a été débité. Vos articles sont toujours conservés
        dans votre panier.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/checkout"
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Réessayer le paiement
        </Link>
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-5 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          <ShoppingBag className="h-4 w-4" />
          Voir mon panier
        </Link>
      </div>
    </div>
  );
}
