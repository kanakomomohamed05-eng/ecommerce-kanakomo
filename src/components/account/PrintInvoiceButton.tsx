"use client";

import { Printer } from "lucide-react";

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-400 print:hidden cursor-pointer"
    >
      <Printer className="h-4 w-4" />
      Imprimer / Enregistrer en PDF
    </button>
  );
}
