import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { formatPrice } from "@/lib/format";

const confirmTransferSchema = z.object({
  orderNumber: z.string().min(4),
  channel: z.string().min(2),
  transactionRef: z.string().max(120).optional().default(""),
  senderPhone: z.string().max(40).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = confirmTransferSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Informations de confirmation invalides." },
        { status: 400 }
      );
    }

    const { orderNumber, channel, transactionRef, senderPhone } = parsed.data;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const serviceClient = createServiceRoleClient();
    const dbClient = serviceClient ?? supabase;

    const { data: order } = await dbClient
      .from("shop_orders")
      .select("*")
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (!order) {
      return NextResponse.json(
        { error: "Commande introuvable." },
        { status: 404 }
      );
    }

    const refClean = transactionRef.trim() || "Validation directe";
    await dbClient
      .from("shop_orders")
      .update({
        status: "processing",
        payment_channel: channel,
        tracking_carrier: `${channel} (${refClean})`,
      })
      .eq("id", order.id);

    const formattedTotal = formatPrice(
      order.total_cents,
      order.currency || "XOF"
    );

    // Also post an automatic receipt message into the user's WhatsApp thread with Mohamed Kanakomo if logged in
    if (user) {
      const senderName =
        (user.user_metadata?.full_name as string | undefined) ||
        order.customer_name ||
        "Client";
      await supabase.from("shop_messages").insert({
        conversation_user_id: user.id,
        sender_id: user.id,
        sender_name: senderName,
        sender_role: "client",
        message_type: "text",
        content: `✅ Paiement ${channel} envoyé pour la commande ${orderNumber} (${formattedTotal}).\nTéléphone : ${senderPhone || order.customer_phone || "—"}\nRéf : ${refClean}`,
        is_read: false,
      });
    }

    await Promise.all([
      dispatchNotification(
        {
          audience: "admin",
          kind: "order",
          title: `Transfert ${channel} reçu • ${orderNumber}`,
          body: `${order.customer_name} a confirmé ${formattedTotal} (Réf : ${refClean}).`,
          url: "/admin",
        },
        true
      ),
      user?.id
        ? dispatchNotification(
            {
              audience: "user",
              userId: user.id,
              kind: "order",
              title: `Paiement ${channel} enregistré — ${orderNumber}`,
              body: `Merci ! Mohamed Kanakomo vérifie votre paiement de ${formattedTotal} et prépare l'expédition.`,
              url: "/account",
            },
            true
          )
        : Promise.resolve(),
      sendOrderConfirmationEmail({
        to: order.customer_email,
        customerName: order.customer_name,
        orderNumber: order.order_number,
        totalCents: order.total_cents,
        currency: order.currency,
      }),
    ]);

    return NextResponse.json({
      ok: true,
      url: `/checkout/success?order=${encodeURIComponent(orderNumber)}&provider=mobile_money&amount=${order.total_cents}&currency=${order.currency}`,
    });
  } catch (err) {
    console.error("Confirm transfer error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la validation du paiement." },
      { status: 500 }
    );
  }
}
