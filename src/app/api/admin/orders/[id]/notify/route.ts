import { NextResponse } from "next/server";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { sendShippingNotificationEmail } from "@/lib/email";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { isAdmin } = await getAuthContext();
  if (!isAdmin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { id } = await context.params;
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("shop_orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!order || !order.tracking_number) {
    return NextResponse.json(
      { error: "Commande ou numéro de suivi introuvable." },
      { status: 404 }
    );
  }

  const sent = await sendShippingNotificationEmail({
    to: order.customer_email,
    customerName: order.customer_name,
    orderNumber: order.order_number,
    carrier: order.tracking_carrier || "Transporteur Express",
    trackingNumber: order.tracking_number,
  });

  return NextResponse.json({ sent });
}
