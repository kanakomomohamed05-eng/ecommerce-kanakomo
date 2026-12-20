import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications";

const broadcastSchema = z.object({
  title: z.string().min(2).max(120),
  body: z.string().min(3).max(300),
  url: z.string().default("/products"),
});

export async function POST(request: Request) {
  const { user, isAdmin } = await getAuthContext();
  if (!user || !isAdmin) {
    return NextResponse.json(
      { error: "Réservé à l'administrateur Mohamed Kanakomo." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const parsed = broadcastSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Titre et message publicitaire requis." },
      { status: 400 }
    );
  }

  const { pushSent, pushTotal } = await dispatchNotification(
    {
      audience: "all",
      kind: "promo",
      title: parsed.data.title,
      body: parsed.data.body,
      url: parsed.data.url || "/products",
    },
    true
  );

  return NextResponse.json({
    sent: pushSent,
    total: pushTotal,
    message:
      pushTotal > 0
        ? `Notification diffusée dans la cloche de tous les utilisateurs + Push envoyé à ${pushSent}/${pushTotal} appareil(s) !`
        : "Notification publiée dans la cloche de tous les utilisateurs (0 appareil abonné au Push Web pour le moment).",
  });
}
