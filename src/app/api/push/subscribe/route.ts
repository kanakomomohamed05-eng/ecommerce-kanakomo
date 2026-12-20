import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";

const subSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(6),
  }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = subSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Souscription push invalide." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const dbClient = createServiceRoleClient() ?? supabase;
    const { error } = await dbClient.from("shop_push_subscriptions").upsert(
      {
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
        user_id: user?.id ?? null,
        user_agent: request.headers.get("user-agent") || null,
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return NextResponse.json(
        { error: "Impossible d'enregistrer les notifications." },
        { status: 500 }
      );
    }

    return NextResponse.json({ subscribed: true });
  } catch {
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
