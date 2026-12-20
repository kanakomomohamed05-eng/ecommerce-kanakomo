import * as webpush from "web-push";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";

export interface NotificationPayload {
  audience: "user" | "admin" | "all";
  userId?: string | null;
  kind?: string;
  title: string;
  body: string;
  url?: string;
}

/**
 * Inserts an in-app notification (best-effort, never throws if table isn't migrated yet)
 * and optionally triggers Web Push notifications to subscribed devices.
 */
export async function dispatchNotification(
  payload: NotificationPayload,
  sendPush = true
): Promise<{ pushSent: number; pushTotal: number }> {
  const db = createServiceRoleClient() ?? (await createClient());

  try {
    await db.from("shop_notifications").insert({
      audience: payload.audience,
      user_id: payload.audience === "user" ? payload.userId ?? null : null,
      kind: payload.kind || "info",
      title: payload.title,
      body: payload.body,
      url: payload.url || "/",
    });
  } catch {
    // Best-effort in-app notification
  }

  if (!sendPush) {
    return { pushSent: 0, pushTotal: 0 };
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) {
    return { pushSent: 0, pushTotal: 0 };
  }

  webpush.setVapidDetails(
    "mailto:kanakomomohamed05@gmail.com",
    publicKey,
    privateKey
  );

  let query = db
    .from("shop_push_subscriptions")
    .select("id, endpoint, p256dh, auth, user_id");

  if (payload.audience === "user" && payload.userId) {
    query = query.eq("user_id", payload.userId);
  } else if (payload.audience === "admin") {
    const { data: admins } = await db.from("shop_admins").select("user_id");
    const adminIds = (admins ?? []).map((a) => a.user_id);
    if (adminIds.length === 0) return { pushSent: 0, pushTotal: 0 };
    query = query.in("user_id", adminIds);
  }

  const { data: subs } = await query;
  const list = subs ?? [];
  if (list.length === 0) return { pushSent: 0, pushTotal: 0 };

  const jsonPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/",
  });

  let pushSent = 0;
  const expiredIds: string[] = [];

  await Promise.all(
    list.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          jsonPayload
        );
        pushSent += 1;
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
    await db.from("shop_push_subscriptions").delete().in("id", expiredIds);
  }

  return { pushSent, pushTotal: list.length };
}
