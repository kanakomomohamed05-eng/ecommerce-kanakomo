import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications";

const notifySchema = z.object({
  event: z.enum(["message", "status"]),
  recipientUserId: z.string().uuid().optional(),
  preview: z.string().min(1).max(240),
});

export async function POST(request: Request) {
  try {
    const { user, isAdmin } = await getAuthContext();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = notifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides." }, { status: 400 });
    }

    const senderName = isAdmin
      ? "Mohamed Kanakomo"
      : (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split("@")[0] ||
        "Client";

    if (parsed.data.event === "status") {
      if (isAdmin) {
        await dispatchNotification(
          {
            audience: "all",
            kind: "status",
            title: "Nouveau statut WhatsApp — Mohamed Kanakomo ✨",
            body: parsed.data.preview,
            url: "/chat",
          },
          true
        );
      } else {
        await dispatchNotification(
          {
            audience: "admin",
            kind: "status",
            title: `Nouveau statut client (${senderName})`,
            body: parsed.data.preview,
            url: "/chat",
          },
          true
        );
      }
      return NextResponse.json({ ok: true });
    }

    // Chat message notification
    if (isAdmin && parsed.data.recipientUserId) {
      await dispatchNotification(
        {
          audience: "user",
          userId: parsed.data.recipientUserId,
          kind: "chat",
          title: "Mohamed Kanakomo vous a écrit sur WhatsApp 💬",
          body: parsed.data.preview,
          url: "/chat",
        },
        true
      );
    } else if (!isAdmin) {
      await dispatchNotification(
        {
          audience: "admin",
          kind: "chat",
          title: `WhatsApp • ${senderName}`,
          body: parsed.data.preview,
          url: "/chat",
        },
        true
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Chat notification error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
