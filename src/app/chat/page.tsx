import Link from "next/link";
import {
  MessageCircle,
  ArrowRight,
  CircleDot,
  ShieldCheck,
  Phone,
  Mic,
  Image as ImageIcon,
} from "lucide-react";
import {
  createClient,
  createServiceRoleClient,
  getAuthContext,
} from "@/lib/supabase/server";
import { SUPER_ADMIN_EMAIL } from "@/lib/admin";
import { WhatsAppChatClient } from "@/components/chat/WhatsAppChatClient";
import type { ShopMessage, ShopStatus } from "@/types/shop";

export const metadata = {
  title: "WhatsApp Direct & Statuts 24h",
  robots: { index: false, follow: false },
};

export interface ChatProductOption {
  id: string;
  name: string;
  slug: string;
  brand: string;
  price_cents: number;
  image_url: string;
}

export interface ChatClientDirectoryItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
}

export default async function ChatPage() {
  const [{ user, isAdmin }, supabase] = await Promise.all([
    getAuthContext(),
    createClient(),
  ]);

  const nowIso = new Date().toISOString();

  // Always load active 24h statuses so even visitors see Mohamed Kanakomo's statuses
  const { data: statusesData } = await supabase
    .from("shop_statuses")
    .select("*")
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  const activeStatuses = (statusesData ?? []) as ShopStatus[];

  if (!user) {
    const adminStatuses = activeStatuses.filter((s) => s.author_role === "admin");
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <div className="rounded-3xl border border-emerald-500/25 bg-[#111b21] p-6 sm:p-10 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/30 bg-[#00a884]/20 text-emerald-400">
            <MessageCircle className="h-8 w-8" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Espace Officiel Mohamed Kanakomo
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
            WhatsApp Direct & Statuts 24h
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-300 leading-relaxed">
            Connectez-vous ou créez un compte gratuit en 15 secondes pour discuter en direct avec{" "}
            <strong className="text-emerald-400">Mohamed Kanakomo</strong> (texte, message vocal 🎤, photos, vidéos, partage de produits) et publier vos statuts 24h.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2.5 text-xs text-zinc-300">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#202c33] px-3 py-1.5">
              <Mic className="h-3.5 w-3.5 text-emerald-400" /> Messages vocaux
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#202c33] px-3 py-1.5">
              <ImageIcon className="h-3.5 w-3.5 text-emerald-400" /> Photos & Vidéos
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#202c33] px-3 py-1.5">
              <CircleDot className="h-3.5 w-3.5 text-amber-400" /> Statuts 24h ({activeStatuses.length})
            </span>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/login?next=/chat"
              className="inline-flex items-center gap-2 rounded-xl bg-[#00a884] px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              Se connecter au Chat
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register?next=/chat"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#202c33] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2a3942]"
            >
              Créer un compte client
            </Link>
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="text-xs text-zinc-400">
              Ou contactez directement Mohamed Kanakomo sur WhatsApp Mobile :
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2.5">
              <a
                href="https://wa.me/22364272918?text=Bonjour%20Mohamed%20Kanakomo%2C%20je%20visite%20Kanakomo%20Beaut%C3%A9"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                <Phone className="h-3.5 w-3.5" />
                +223 64 27 29 18
              </a>
              <a
                href="https://wa.me/22370553766?text=Bonjour%20Mohamed%20Kanakomo%2C%20je%20visite%20Kanakomo%20Beaut%C3%A9"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                <Phone className="h-3.5 w-3.5" />
                +223 70 55 37 66
              </a>
            </div>
          </div>
        </div>

        {adminStatuses.length > 0 && (
          <div className="mt-8 rounded-2xl border border-amber-500/25 bg-[#111b21] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Statuts 24h en direct — Mohamed Kanakomo ({adminStatuses.length})
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {adminStatuses.slice(0, 4).map((st) => (
                <div
                  key={st.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#202c33] p-3.5"
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full ring-2 ring-amber-400 text-xs font-bold text-white overflow-hidden"
                    style={{ backgroundColor: st.bg_color }}
                  >
                    MK
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">
                      {st.author_name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-zinc-300">
                      {st.content || "Photo / Vidéo statut 24h"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  let msgQuery = supabase
    .from("shop_messages")
    .select("*")
    .order("created_at", { ascending: true });

  if (!isAdmin) {
    msgQuery = msgQuery.eq("conversation_user_id", user.id);
  }

  const [{ data: messagesData }, { data: productsData }] = await Promise.all([
    msgQuery,
    supabase
      .from("shop_products")
      .select("id, name, slug, brand, price_cents, image_url")
      .eq("is_active", true)
      .order("featured", { ascending: false })
      .limit(40),
  ]);

  // Build client directory for Admin so Mohamed Kanakomo can message ANY client first
  const clientDirectoryMap = new Map<string, ChatClientDirectoryItem>();
  if (isAdmin) {
    const serviceClient = createServiceRoleClient();
    const dbClient = serviceClient ?? supabase;

    const [{ data: profilesData }, { data: ordersData }] = await Promise.all([
      dbClient
        .from("shop_profiles")
        .select("user_id, full_name, email, phone")
        .limit(200),
      dbClient
        .from("shop_orders")
        .select("user_id, customer_name, customer_email, customer_phone")
        .not("user_id", "is", null)
        .limit(200),
    ]);

    for (const p of profilesData ?? []) {
      if (
        p.user_id &&
        p.user_id !== user.id &&
        p.email?.toLowerCase() !== SUPER_ADMIN_EMAIL
      ) {
        clientDirectoryMap.set(p.user_id, {
          id: p.user_id,
          name: p.full_name || p.email?.split("@")[0] || "Client",
          email: p.email || "",
          phone: p.phone,
        });
      }
    }

    for (const o of ordersData ?? []) {
      if (o.user_id && o.user_id !== user.id && !clientDirectoryMap.has(o.user_id)) {
        clientDirectoryMap.set(o.user_id, {
          id: o.user_id,
          name: o.customer_name || o.customer_email?.split("@")[0] || "Client",
          email: o.customer_email || "",
          phone: o.customer_phone,
        });
      }
    }

    if (serviceClient) {
      try {
        const { data: authList } = await serviceClient.auth.admin.listUsers({
          perPage: 200,
        });
        for (const au of authList?.users ?? []) {
          if (
            au.id !== user.id &&
            au.email?.toLowerCase() !== SUPER_ADMIN_EMAIL &&
            !clientDirectoryMap.has(au.id)
          ) {
            clientDirectoryMap.set(au.id, {
              id: au.id,
              name:
                (au.user_metadata?.full_name as string | undefined) ||
                au.email?.split("@")[0] ||
                "Client",
              email: au.email || "",
              phone: (au.user_metadata?.phone as string | undefined) || null,
            });
          }
        }
      } catch {
        // Ignore admin listUsers fallback error
      }
    }
  }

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
      initialStatuses={activeStatuses}
      products={(productsData ?? []) as ChatProductOption[]}
      clientDirectory={Array.from(clientDirectoryMap.values())}
    />
  );
}
