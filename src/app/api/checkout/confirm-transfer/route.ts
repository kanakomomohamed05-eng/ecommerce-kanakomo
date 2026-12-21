import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications";
import { formatPrice } from "@/lib/format";

const FAKE_REFS = new Set([
  "00000",
  "000000",
  "11111",
  "111111",
  "12345",
  "123456",
  "1234567",
  "12345678",
  "test",
  "teste",
  "aucun",
  "non",
  "oui",
  "ok",
]);

const confirmTransferSchema = z.object({
  orderNumber: z.string().min(4),
  channel: z.string().min(2),
  transactionRef: z.string().max(120).optional().default(""),
  senderPhone: z.string().min(6).max(40),
  receiptImageUrl: z.string().url().nullable().optional(),
  confirmedDebited: z.boolean().refine((v) => v === true, {
    message: "Confirmation de débit requise.",
  }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = confirmTransferSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Veuillez d'abord effectuer le transfert dans votre application Mobile Money, renseigner votre numéro, l'ID de transaction et cocher la confirmation.",
        },
        { status: 400 }
      );
    }

    const {
      orderNumber,
      channel,
      transactionRef,
      senderPhone,
      receiptImageUrl,
    } = parsed.data;

    const refClean = transactionRef.trim();
    const normalizedRef = refClean.toLowerCase().replace(/\s+/g, "");

    if (
      (!refClean || refClean.length < 5 || FAKE_REFS.has(normalizedRef) || /^(.)\1{4,}$/.test(normalizedRef)) &&
      !receiptImageUrl
    ) {
      return NextResponse.json(
        {
          error:
            "Référence de transaction invalide. Ouvrez d'abord Wave / Mobile Money, effectuez réellement le transfert, puis copiez le véritable ID de transaction du reçu (ou joignez la capture d'écran du reçu).",
        },
        { status: 400 }
      );
    }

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

    // IMPORTANT: Keep order status STRICTLY 'pending' (NOT 'paid' and NOT 'processing')
    // until Mohamed Kanakomo actually verifies the funds arrived in his Wave / Mobile Money wallet!
    if (serviceClient) {
      await serviceClient
        .from("shop_orders")
        .update({
          status: "pending",
          payment_channel: channel,
          customer_phone: senderPhone.trim() || order.customer_phone,
          tracking_carrier: `À VÉRIFIER ${channel} (Réf: ${refClean || "Capture jointe"})`,
        })
        .eq("id", order.id)
        .eq("status", "pending");
    }

    const formattedTotal = formatPrice(
      order.total_cents,
      order.currency || "XOF"
    );

    // Send the proof (text + optional Wave receipt screenshot) to Mohamed Kanakomo's WhatsApp Admin inbox
    if (user) {
      const senderName =
        (user.user_metadata?.full_name as string | undefined) ||
        order.customer_name ||
        "Client";

      if (receiptImageUrl) {
        await supabase.from("shop_messages").insert({
          conversation_user_id: user.id,
          sender_id: user.id,
          sender_name: senderName,
          sender_role: "client",
          message_type: "image",
          media_url: receiptImageUrl,
          content: `⏳ Capture de transfert ${channel} à vérifier pour ${orderNumber} (${formattedTotal}) — Tél: ${senderPhone} — Réf: ${refClean || "voir capture"}`,
          is_read: false,
        });
      } else {
        await supabase.from("shop_messages").insert({
          conversation_user_id: user.id,
          sender_id: user.id,
          sender_name: senderName,
          sender_role: "client",
          message_type: "text",
          content: `⏳ Déclaration de transfert ${channel} (À VÉRIFIER SUR VOTRE TÉLÉPHONE) :\nCommande : ${orderNumber}\nMontant attendu : ${formattedTotal}\nTéléphone client : ${senderPhone}\nID Transaction déclaré : ${refClean}`,
          is_read: false,
        });
      }
    }

    await Promise.all([
      dispatchNotification(
        {
          audience: "admin",
          kind: "order",
          title: `⏳ À VÉRIFIER sur ${channel} • ${orderNumber}`,
          body: `Vérifiez si ${formattedTotal} est bien arrivé de ${senderPhone} (Réf: ${refClean || "capture"}) avant de marquer Payée.`,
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
              title: `⏳ Vérification ${channel} en cours — ${orderNumber}`,
              body: `Référence reçue (${refClean || "capture"}). Votre commande passera en « Payée » dès réception effective des ${formattedTotal} sur le compte de Mohamed Kanakomo.`,
              url: "/account",
            },
            false
          )
        : Promise.resolve(),
    ]);

    return NextResponse.json({
      ok: true,
      url: `/checkout/success?order=${encodeURIComponent(orderNumber)}&provider=transfer_pending&channel=${encodeURIComponent(channel)}&amount=${order.total_cents}&currency=${order.currency}&ref=${encodeURIComponent(refClean || "Capture")}`,
    });
  } catch (err) {
    console.error("Confirm transfer error:", err);
    return NextResponse.json(
      { error: "Erreur lors de l'envoi de la référence de paiement." },
      { status: 500 }
    );
  }
}
