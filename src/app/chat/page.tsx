import Link from "next/link";
import { MessageCircle, ArrowRight } from "lucide-react";
import { createClient, getAuthContext } from "@/lib/supabase/server";
import { WhatsAppChatClient } from "@/components/chat/WhatsAppChatClient";
import type { ShopMessage } from "@/types/shop";

export const metadata = {
  title: "WhatsApp Direct avec Mohamed Kanakomo — Kanakomo Beauté",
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
          Discussion WhatsApp avec Mohamed Kanakomo
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Connectez-vous ou créez votre compte client pour échanger par message
          écrit, message vocal (🎤) ou photo avec l&apos;administrateur de la
          boutique.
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
  let query = supabase
    .from("shop_messages")
    .select("*")
    .order("created_at", { ascending: true });

  if (!isAdmin) {
    query = query.eq("conversation_user_id", user.id);
  }

  const { data } = await query;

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
      initialMessages={(data ?? []) as ShopMessage[]}
    />
  );
}
