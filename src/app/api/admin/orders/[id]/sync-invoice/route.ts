import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/supabase/server";
import { syncOrderToFactureApp } from "@/lib/invoice-sync";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, isAdmin } = await getAuthContext();
  if (!user || !isAdmin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { id } = await context.params;
  const result = await syncOrderToFactureApp(id);

  if (!result.invoiceId) {
    return NextResponse.json(
      { error: result.error || "Erreur de synchronisation." },
      { status: 500 }
    );
  }

  return NextResponse.json(result);
}
