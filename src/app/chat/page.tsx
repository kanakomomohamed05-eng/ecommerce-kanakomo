import Link from "next/link";
import { MessageCircle, ArrowRight } from "lucide-react";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { WhatsAppChatClient } from "@/components/chat/WhatsAppChatClient";
import type { ShopMessage, ShopStatus } from "@/types/shop";

export const metadata = {
  title: "WhatsApp Direct & Statuts — Kanakomo Beauté",
};

export default async function ChatPage() {
  const { user, isAdmin } = await getAuthContext();

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
          <MessageCircle className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">
          WhatsApp & Statuts — Mohamed Kanakomo
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Connectez-vous ou créez votre compte client pour voir les statuts 24h,
          publier votre statut et discuter par message écrit, vocal (🎤) ou
          photo avec Mohamed Kanakomo.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/login?next=/chat"
            className="inline-flex items-center gap-2 rounded-xl bg-[#00a884] px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Se connecter
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/register?next=/chat"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Créer un compte
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  let msgQuery = supabase
    .from("shop_messages")
    .select("*")
    .order("created_at", { ascending: true });

  if (!isAdmin) {
    msgQuery = msgQuery.eq("conversation_user_id", user.id);
  }

  const [{ data: messagesData }, { data: statusesData }] = await Promise.all([
    msgQuery,
    supabase
      .from("shop_statuses")
      .select("*")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
  ]);

  return (
    <WhatsAppChatClient
      currentUser={{
        id: user.id,
        name:
          (user.user_metadata?.full_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "Client",
        email: user.email || "",
        isAdmin,
      }}
      initialMessages={(messagesData ?? []) as ShopMessage[]}
      initialStatuses={(statusesData ?? []) as ShopStatus[]}
    />
  );
}
