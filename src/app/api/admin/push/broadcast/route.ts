import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { z } from "zod";
import {
  createClient,
  createServiceRoleClient,
  getAuthContext,
} from "@/lib/supabase/server";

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

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();

  if (!publicKey || !privateKey) {
    return NextResponse.json(
      {
        error:
          "Clés VAPID manquantes. Ajoutez NEXT_PUBLIC_VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY.",
      },
      { status: 503 }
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

  webpush.setVapidDetails(
    "mailto:kanakomomohamed05@gmail.com",
    publicKey,
    privateKey
  );

  const dbClient = createServiceRoleClient() ?? (await createClient());
  const { data: subs } = await dbClient
    .from("shop_push_subscriptions")
    .select("id, endpoint, p256dh, auth");

  const list = subs ?? [];
  if (list.length === 0) {
    return NextResponse.json({
      sent: 0,
      total: 0,
      message: "Aucun appareil abonné aux notifications pour le moment.",
    });
  }

  const payload = JSON.stringify({
    title: parsed.data.title,
    body: parsed.data.body,
    url: parsed.data.url || "/products",
  });

  let sent = 0;
  const expiredIds: string[] = [];

  await Promise.all(
    list.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sent += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id);
        }
      }
    })
  );

  if (expiredIds.length > 0) {
    await dbClient
      .from("shop_push_subscriptions")
      .delete()
      .in("id", expiredIds);
  }

  return NextResponse.json({
    sent,
    total: list.length,
    cleaned: expiredIds.length,
  });
}
