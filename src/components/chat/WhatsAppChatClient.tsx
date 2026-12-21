"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Send,
  Mic,
  Square,
  Trash2,
  Image as ImageIcon,
  MessageCircle,
  ArrowLeft,
  CheckCheck,
  Loader2,
  ShieldCheck,
  User as UserIcon,
  CircleDot,
  Plus,
  X,
  Search,
  Smile,
  Reply,
  ShoppingBag,
  Camera,
  Phone,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  FileText,
  ExternalLink,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCurrency } from "@/context/CurrencyContext";
import {
  encodeRichContent,
  isVideoUrl,
  parseRichContent,
  summarizeMessagePreview,
  type ParsedQuote,
} from "@/lib/whatsapp-format";
import type {
  ChatClientDirectoryItem,
  ChatProductOption,
} from "@/app/chat/page";
import type { ShopMessage, ShopStatus } from "@/types/shop";

interface WhatsAppChatClientProps {
  currentUser: {
    id: string;
    name: string;
    email: string;
    isAdmin: boolean;
  };
  initialMessages: ShopMessage[];
  initialStatuses: ShopStatus[];
  products: ChatProductOption[];
  clientDirectory: ChatClientDirectoryItem[];
}

const STATUS_COLORS = [
  "#005c4b",
  "#92400e",
  "#9f1239",
  "#1e3a8a",
  "#581c87",
  "#115e59",
  "#3f3f46",
  "#7c2d12",
];

const QUICK_EMOJIS = [
  "😀",
  "😍",
  "🥰",
  "🔥",
  "✨",
  "🙏",
  "💯",
  "❤️",
  "👍",
  "🎉",
  "🧴",
  "🛍️",
  "📦",
  "💎",
  "🌟",
  "✅",
];

const STATUS_REACTIONS = ["❤️", "🔥", "😍", "👏", "💯", "🛍️"];

const QUICK_PROMPTS = [
  "Bonjour Mohamed, je cherche une pommade au beurre de karité.",
  "Quels sont les délais et frais de livraison ?",
  "Je veux commander avec Paiement à la livraison ou Orange Money.",
];

const CHAT_BUCKET = "shop-chat-media";
const ADMIN_VIDEO_BUCKET = "shop-ads-media";
const DELETED_MSG_TEXT = "🚫 Ce message a été supprimé";
const SEEN_STATUS_STORAGE_KEY = "kanakomo_seen_statuses_v1";

interface ConversationSummary {
  userId: string;
  clientName: string;
  clientEmail?: string;
  lastMessage: ShopMessage | null;
  messageCount: number;
  unreadCount: number;
}

interface StatusGroup {
  userId: string;
  authorName: string;
  authorRole: "admin" | "client";
  items: ShopStatus[];
  latestAt: string;
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatDayLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const todayStr = now.toDateString();
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  if (d.toDateString() === todayStr) return "Aujourd'hui";
  if (d.toDateString() === yest.toDateString()) return "Hier";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function formatRemainingHours(expiresIso: string): string {
  const diffMs = new Date(expiresIso).getTime() - Date.now();
  if (diffMs <= 0) return "Expiré";
  const h = Math.max(1, Math.ceil(diffMs / 3600000));
  return h > 24 ? "Actif" : `${h}h restantes`;
}

function formatDuration(sec: number | null): string {
  if (!sec || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function VoicePlayer({
  src,
  durationSec,
}: {
  src: string;
  durationSec: number | null;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);

  const cycleSpeed = () => {
    const next: 1 | 1.5 | 2 = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  return (
    <div className="my-1 flex flex-col gap-1 min-w-0">
      <div className="flex items-center gap-2 min-w-0">
        <audio
          ref={audioRef}
          controls
          preload="metadata"
          src={src}
          className="h-9 w-full max-w-[210px] sm:max-w-[250px]"
        />
        <button
          type="button"
          onClick={cycleSpeed}
          className="shrink-0 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300 hover:bg-black/50 cursor-pointer"
          title="Vitesse de lecture"
        >
          {speed}x
        </button>
      </div>
      <p className="text-[11px] opacity-80">
        🎤 Message vocal ({formatDuration(durationSec)})
      </p>
    </div>
  );
}

export function WhatsAppChatClient({
  currentUser,
  initialMessages,
  initialStatuses,
  products,
  clientDirectory,
}: WhatsAppChatClientProps) {
  const { formatEur } = useCurrency();

  const [waMode, setWaMode] = useState<"chats" | "statuses">("chats");
  const [messages, setMessages] = useState<ShopMessage[]>(initialMessages);
  const [statuses, setStatuses] = useState<ShopStatus[]>(initialStatuses);

  // Admin conversation filter & client directory modal
  const [searchConv, setSearchConv] = useState("");
  const [convFilter, setConvFilter] = useState<"all" | "unread">("all");
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [manualClientMap, setManualClientMap] = useState<
    Record<string, ChatClientDirectoryItem>
  >(() =>
    Object.fromEntries(clientDirectory.map((c) => [c.id, c]))
  );

  const [selectedConversationId, setSelectedConversationId] = useState<string>(
    currentUser.isAdmin ? "" : currentUser.id
  );
  const [mobileShowThread, setMobileShowThread] = useState(
    !currentUser.isAdmin
  );

  // Thread search & lightbox
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadQuery, setThreadQuery] = useState("");
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Reply / Emoji / Product picker state
  const [replyQuote, setReplyQuote] = useState<ParsedQuote | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productSearch, setProductSearch] = useState("");

  // Seen statuses tracking
  const [seenStatusIds, setSeenStatusIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(SEEN_STATUS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Grouped Story Viewer state
  const [activeStoryGroupUserId, setActiveStoryGroupUserId] = useState<
    string | null
  >(null);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [storyPaused, setStoryPaused] = useState(false);
  const [storyProgress, setStoryProgress] = useState(0);
  const [statusReplyText, setStatusReplyText] = useState("");
  const [statusReplySending, setStatusReplySending] = useState(false);

  // Publish new status modal state
  const [newStatusOpen, setNewStatusOpen] = useState(false);
  const [newStatusText, setNewStatusText] = useState("");
  const [newStatusColor, setNewStatusColor] = useState(STATUS_COLORS[0]);
  const [newStatusFile, setNewStatusFile] = useState<File | null>(null);
  const [publishingStatus, setPublishingStatus] = useState(false);

  // Message composer state
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const markStatusSeen = useCallback((statusId: string) => {
    setSeenStatusIds((prev) => {
      if (prev.includes(statusId)) return prev;
      const next = [...prev, statusId];
      try {
        window.localStorage.setItem(
          SEEN_STATUS_STORAGE_KEY,
          JSON.stringify(next.slice(-200))
        );
      } catch {
        // Ignore storage quota
      }
      return next;
    });
  }, []);

  // Group active statuses per author (Mohamed Kanakomo always first!)
  const statusGroups = useMemo<StatusGroup[]>(() => {
    const map = new Map<string, StatusGroup>();
    const sorted = [...statuses].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    for (const st of sorted) {
      const existing = map.get(st.user_id);
      if (!existing) {
        map.set(st.user_id, {
          userId: st.user_id,
          authorName:
            st.author_role === "admin" ? "Mohamed Kanakomo" : st.author_name,
          authorRole: st.author_role,
          items: [st],
          latestAt: st.created_at,
        });
      } else {
        existing.items.push(st);
        existing.latestAt = st.created_at;
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.authorRole === "admin" && b.authorRole !== "admin") return -1;
      if (b.authorRole === "admin" && a.authorRole !== "admin") return 1;
      return new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime();
    });
  }, [statuses]);

  const activeStoryGroup = useMemo(
    () =>
      statusGroups.find((g) => g.userId === activeStoryGroupUserId) ?? null,
    [statusGroups, activeStoryGroupUserId]
  );

  const viewingStatus =
    activeStoryGroup?.items[
      Math.min(activeStoryIndex, (activeStoryGroup?.items.length ?? 1) - 1)
    ] ?? null;

  const openStoryGroup = (group: StatusGroup) => {
    const firstUnseenIdx = group.items.findIndex(
      (item) => !seenStatusIds.includes(item.id)
    );
    const startIdx = firstUnseenIdx >= 0 ? firstUnseenIdx : 0;
    setActiveStoryGroupUserId(group.userId);
    setActiveStoryIndex(startIdx);
    setStoryProgress(0);
    setStoryPaused(false);
    setStatusReplyText("");
    if (group.items[startIdx]) {
      markStatusSeen(group.items[startIdx].id);
    }
  };

  const advanceStory = useCallback(
    (dir: 1 | -1) => {
      if (!activeStoryGroup) return;
      const nextIdx = activeStoryIndex + dir;
      if (nextIdx < 0) {
        setActiveStoryIndex(0);
        setStoryProgress(0);
        return;
      }
      if (nextIdx >= activeStoryGroup.items.length) {
        setActiveStoryGroupUserId(null);
        setStoryProgress(0);
        return;
      }
      setActiveStoryIndex(nextIdx);
      setStoryProgress(0);
      markStatusSeen(activeStoryGroup.items[nextIdx].id);
    },
    [activeStoryGroup, activeStoryIndex, markStatusSeen]
  );

  // Story auto-advance timer (6s for text/image; video advances via onEnded)
  useEffect(() => {
    if (!viewingStatus || storyPaused) return;
    if (isVideoUrl(viewingStatus.media_url)) return;

    const interval = setInterval(() => {
      setStoryProgress((p) => {
        if (p >= 100) {
          advanceStory(1);
          return 0;
        }
        return p + 2; // 50 ticks * 120ms = 6.0s
      });
    }, 120);

    return () => clearInterval(interval);
  }, [viewingStatus, storyPaused, advanceStory]);

  // Build conversations list for Admin (combining messages + selected manual client)
  const conversations = useMemo<ConversationSummary[]>(() => {
    const map = new Map<string, ConversationSummary>();

    for (const msg of messages) {
      const dirClient = manualClientMap[msg.conversation_user_id];
      const existing = map.get(msg.conversation_user_id);
      const clientName =
        msg.sender_role === "client"
          ? msg.sender_name
          : existing?.clientName || dirClient?.name || "Client";
      const isUnreadIncoming =
        msg.sender_id !== currentUser.id && !msg.is_read;

      if (!existing) {
        map.set(msg.conversation_user_id, {
          userId: msg.conversation_user_id,
          clientName,
          clientEmail: dirClient?.email,
          lastMessage: msg,
          messageCount: 1,
          unreadCount: isUnreadIncoming ? 1 : 0,
        });
      } else {
        if (msg.sender_role === "client") {
          existing.clientName = msg.sender_name;
        }
        existing.lastMessage = msg;
        existing.messageCount += 1;
        if (isUnreadIncoming) existing.unreadCount += 1;
      }
    }

    // If Admin opened a new chat with a client from directory who has 0 messages yet
    if (
      currentUser.isAdmin &&
      selectedConversationId &&
      !map.has(selectedConversationId)
    ) {
      const dirClient = manualClientMap[selectedConversationId];
      map.set(selectedConversationId, {
        userId: selectedConversationId,
        clientName: dirClient?.name || "Nouveau client",
        clientEmail: dirClient?.email,
        lastMessage: null,
        messageCount: 0,
        unreadCount: 0,
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      const tA = a.lastMessage
        ? new Date(a.lastMessage.created_at).getTime()
        : Number.MAX_SAFE_INTEGER;
      const tB = b.lastMessage
        ? new Date(b.lastMessage.created_at).getTime()
        : Number.MAX_SAFE_INTEGER;
      return tB - tA;
    });
  }, [messages, manualClientMap, currentUser.id, currentUser.isAdmin, selectedConversationId]);

  const totalUnreadMessages = useMemo(
    () =>
      messages.filter((m) => m.sender_id !== currentUser.id && !m.is_read)
        .length,
    [messages, currentUser.id]
  );

  const filteredConversations = useMemo(() => {
    const q = searchConv.trim().toLowerCase();
    return conversations.filter((c) => {
      if (convFilter === "unread" && c.unreadCount === 0) return false;
      if (!q) return true;
      return (
        c.clientName.toLowerCase().includes(q) ||
        (c.clientEmail || "").toLowerCase().includes(q)
      );
    });
  }, [conversations, searchConv, convFilter]);

  const activeConversationId = currentUser.isAdmin
    ? selectedConversationId || conversations[0]?.userId || ""
    : currentUser.id;

  const activeMessages = useMemo(() => {
    const list = messages.filter(
      (m) => m.conversation_user_id === activeConversationId
    );
    const q = threadQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) =>
      (m.content || "").toLowerCase().includes(q)
    );
  }, [messages, activeConversationId, threadQuery]);

  const activeConversation = conversations.find(
    (c) => c.userId === activeConversationId
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (waMode === "chats") {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeMessages.length, activeConversationId, waMode]);

  // Mark unread incoming messages in active conversation as read (`is_read = true`)
  useEffect(() => {
    if (waMode !== "chats" || !activeConversationId) return;
    if (currentUser.isAdmin && !mobileShowThread && typeof window !== "undefined" && window.innerWidth < 768) {
      return;
    }

    const unreadIds = messages
      .filter(
        (m) =>
          m.conversation_user_id === activeConversationId &&
          m.sender_id !== currentUser.id &&
          !m.is_read
      )
      .map((m) => m.id);

    if (unreadIds.length === 0) return;

    const supabase = createClient();
    let cancelled = false;
    void supabase
      .from("shop_messages")
      .update({ is_read: true })
      .in("id", unreadIds)
      .then(({ error: upErr }) => {
        if (!cancelled && !upErr) {
          setMessages((prev) =>
            prev.map((m) =>
              unreadIds.includes(m.id) ? { ...m, is_read: true } : m
            )
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [messages, activeConversationId, currentUser.id, currentUser.isAdmin, waMode, mobileShowThread]);

  // Live Realtime + 5s polling for BOTH shop_messages AND shop_statuses
  useEffect(() => {
    const supabase = createClient();

    const refreshAll = async () => {
      let msgQuery = supabase
        .from("shop_messages")
        .select("*")
        .order("created_at", { ascending: true });
      if (!currentUser.isAdmin) {
        msgQuery = msgQuery.eq("conversation_user_id", currentUser.id);
      }

      const [{ data: msgData }, { data: stData }] = await Promise.all([
        msgQuery,
        supabase
          .from("shop_statuses")
          .select("*")
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false }),
      ]);

      if (msgData) setMessages(msgData as ShopMessage[]);
      if (stData) setStatuses(stData as ShopStatus[]);
    };

    const channel = supabase
      .channel("whatsapp_live_sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shop_messages" },
        () => void refreshAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shop_statuses" },
        () => void refreshAll()
      )
      .subscribe();

    const poll = setInterval(() => void refreshAll(), 5000);

    return () => {
      clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [currentUser.id, currentUser.isAdmin]);

  const fireServerNotification = (params: {
    event: "message" | "status";
    recipientUserId?: string;
    preview: string;
  }) => {
    void fetch("/api/chat/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    }).catch(() => {});
  };

  const sendMessageRecord = async (
    payload: {
      message_type: "text" | "audio" | "image";
      content?: string | null;
      media_url?: string | null;
      audio_duration_sec?: number | null;
    },
    overrideConversationUserId?: string
  ) => {
    const targetConvId = overrideConversationUserId || activeConversationId;
    if (!targetConvId) {
      setError("Sélectionnez d'abord une discussion client.");
      return false;
    }
    setSending(true);
    setError(null);

    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("shop_messages")
      .insert({
        conversation_user_id: targetConvId,
        sender_id: currentUser.id,
        sender_name: currentUser.isAdmin
          ? "Mohamed Kanakomo"
          : currentUser.name,
        sender_role: currentUser.isAdmin ? "admin" : "client",
        message_type: payload.message_type,
        content: payload.content ?? null,
        media_url: payload.media_url ?? null,
        audio_duration_sec: payload.audio_duration_sec ?? null,
        is_read: false,
      })
      .select()
      .single();

    setSending(false);

    if (insertError) {
      setError(`Impossible d'envoyer le message : ${insertError.message}`);
      return false;
    }

    if (data) {
      const created = data as ShopMessage;
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created]
      );
      setReplyQuote(null);
      setEmojiOpen(false);

      fireServerNotification({
        event: "message",
        recipientUserId: currentUser.isAdmin ? targetConvId : undefined,
        preview: summarizeMessagePreview(
          created.message_type,
          created.content,
          created.media_url
        ),
      });
    }
    return true;
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !activeConversationId) return;
    setText("");
    const encoded = encodeRichContent({
      text: trimmed,
      quote: replyQuote,
    });
    await sendMessageRecord({ message_type: "text", content: encoded });
  };

  const handleSendProductCard = async (prod: ChatProductOption) => {
    setProductModalOpen(false);
    const encoded = encodeRichContent({
      quote: replyQuote,
      product: {
        slug: prod.slug,
        name: prod.name,
        priceCents: prod.price_cents,
        imageUrl: prod.image_url,
      },
      text: `Voici le produit : ${prod.name}`,
    });
    await sendMessageRecord({ message_type: "text", content: encoded });
  };

  const handleMediaUpload = async (file: File) => {
    if (!activeConversationId) return;
    if (file.size > 30 * 1024 * 1024) {
      setError("Fichier trop volumineux (maximum 30 Mo).");
      return;
    }
    const isImg = file.type.startsWith("image/");
    const isVid = file.type.startsWith("video/");
    if (!isImg && !(isVid && currentUser.isAdmin)) {
      setError("Veuillez sélectionner une image (JPG, PNG, WebP, GIF).");
      return;
    }

    setUploadingMedia(true);
    setError(null);

    try {
      const supabase = createClient();
      const targetBucket = isVid ? ADMIN_VIDEO_BUCKET : CHAT_BUCKET;
      const cleanMime = (file.type || "image/jpeg").split(";")[0].trim();
      const ext = file.name.split(".").pop()?.toLowerCase() || (isVid ? "mp4" : "jpg");
      const filePath = `${currentUser.id}/chat-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(targetBucket)
        .upload(filePath, file, {
          contentType: cleanMime,
          upsert: true,
        });

      if (uploadError) {
        setError(`Échec d'envoi du média : ${uploadError.message}`);
        return;
      }

      const { data } = supabase.storage
        .from(targetBucket)
        .getPublicUrl(filePath);

      await sendMessageRecord({
        message_type: "image",
        media_url: data.publicUrl,
        content:
          encodeRichContent({
            quote: replyQuote,
            text: text.trim() || undefined,
          }) || (isVid ? "Vidéo" : "Photo"),
      });
      setText("");
    } catch {
      setError("Erreur réseau lors de l'envoi du média.");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    const supabase = createClient();
    const { data: delRows, error: delErr } = await supabase
      .from("shop_messages")
      .delete()
      .eq("id", msgId)
      .select();

    if (!delErr && delRows && delRows.length > 0) {
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
      return;
    }

    // WhatsApp-style soft delete fallback when client RLS only permits UPDATE
    const { data: updRows, error: updErr } = await supabase
      .from("shop_messages")
      .update({
        message_type: "text",
        content: DELETED_MSG_TEXT,
        media_url: null,
        audio_duration_sec: null,
      })
      .eq("id", msgId)
      .select();

    if (!updErr && updRows && updRows.length > 0) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? (updRows[0] as ShopMessage) : m))
      );
    }
  };

  // Publish 24h Status (Text, Photo, OR Video!)
  const handlePublishStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatusText.trim() && !newStatusFile) return;
    setPublishingStatus(true);
    setError(null);

    try {
      const supabase = createClient();
      let mediaUrl: string | null = null;
      let statusType: "text" | "image" = "text";

      if (newStatusFile) {
        if (newStatusFile.size > 35 * 1024 * 1024) {
          setError("Le fichier statut ne doit pas dépasser 35 Mo.");
          setPublishingStatus(false);
          return;
        }
        const isVid = newStatusFile.type.startsWith("video/");
        if (isVid && !currentUser.isAdmin) {
          setError("Les statuts vidéo sont réservés à l'administrateur Mohamed Kanakomo (utilisez une photo pour votre statut client).");
          setPublishingStatus(false);
          return;
        }
        const targetBucket = isVid ? ADMIN_VIDEO_BUCKET : CHAT_BUCKET;
        const cleanMime = (newStatusFile.type || "image/jpeg").split(";")[0].trim();
        const ext = newStatusFile.name.split(".").pop()?.toLowerCase() || (isVid ? "mp4" : "jpg");
        const path = `${currentUser.id}/status-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from(targetBucket)
          .upload(path, newStatusFile, {
            contentType: cleanMime,
            upsert: true,
          });
        if (upErr) {
          setError(`Erreur upload statut : ${upErr.message}`);
          setPublishingStatus(false);
          return;
        }
        mediaUrl = supabase.storage.from(targetBucket).getPublicUrl(path).data
          .publicUrl;
        // Keep DB column value 'image' for Check Constraint compatibility; video detected via URL
        statusType = "image";
      }

      const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

      const { data, error: insErr } = await supabase
        .from("shop_statuses")
        .insert({
          user_id: currentUser.id,
          author_name: currentUser.isAdmin
            ? "Mohamed Kanakomo"
            : currentUser.name,
          author_role: currentUser.isAdmin ? "admin" : "client",
          status_type: statusType,
          content: newStatusText.trim() || null,
          media_url: mediaUrl,
          bg_color: newStatusColor,
          expires_at: expiresAt,
        })
        .select()
        .single();

      if (insErr) {
        setError(`Impossible de publier le statut : ${insErr.message}`);
      } else if (data) {
        const created = data as ShopStatus;
        setStatuses((prev) => [created, ...prev]);
        setNewStatusText("");
        setNewStatusFile(null);
        setNewStatusOpen(false);
        markStatusSeen(created.id);

        fireServerNotification({
          event: "status",
          preview:
            created.content ||
            (isVideoUrl(created.media_url)
              ? "🎬 Nouveau statut vidéo 24h"
              : "📷 Nouveau statut photo 24h"),
        });
      }
    } finally {
      setPublishingStatus(false);
    }
  };

  const handleDeleteStatus = async (id: string) => {
    const supabase = createClient();
    const { error: delErr } = await supabase
      .from("shop_statuses")
      .delete()
      .eq("id", id);
    if (!delErr) {
      setStatuses((prev) => prev.filter((s) => s.id !== id));
      if (activeStoryGroup && activeStoryGroup.items.length <= 1) {
        setActiveStoryGroupUserId(null);
      }
    }
  };

  const handleReplyToStatus = async (replyContent: string) => {
    if (!viewingStatus || !replyContent.trim()) return;
    setStatusReplySending(true);
    const targetConvId = currentUser.isAdmin
      ? viewingStatus.user_id
      : currentUser.id;

    if (currentUser.isAdmin && viewingStatus.user_id === currentUser.id) {
      setStatusReplySending(false);
      return;
    }

    const encoded = encodeRichContent({
      quote: {
        isStatus: true,
        author: viewingStatus.author_name,
        snippet:
          viewingStatus.content ||
          (isVideoUrl(viewingStatus.media_url)
            ? "🎬 Vidéo Statut 24h"
            : "📷 Photo Statut 24h"),
      },
      text: replyContent.trim(),
    });

    const ok = await sendMessageRecord(
      { message_type: "text", content: encoded },
      targetConvId
    );
    setStatusReplySending(false);

    if (ok) {
      setStatusReplyText("");
      setActiveStoryGroupUserId(null);
      if (currentUser.isAdmin) {
        setSelectedConversationId(targetConvId);
      }
      setWaMode("chats");
      setMobileShowThread(true);
    }
  };

  // Voice recording
  const startVoiceRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "L'enregistrement vocal nécessite HTTPS ou localhost sur un navigateur moderne."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeCandidates = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg",
      ];
      const mimeType =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        "Accès au microphone refusé. Autorisez le micro dans votre navigateur pour envoyer un vocal."
      );
    }
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const cancelVoiceRecording = () => {
    stopTimer();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stream.getTracks().forEach((t) => t.stop());
      rec.stop();
    }
    audioChunksRef.current = [];
    setRecording(false);
    setRecordSeconds(0);
  };

  const finishAndSendVoice = async () => {
    const rec = mediaRecorderRef.current;
    if (!rec || !activeConversationId) return;
    stopTimer();
    const duration = Math.max(1, recordSeconds);
    setRecording(false);
    setSending(true);

    const blob = await new Promise<Blob>((resolve) => {
      rec.onstop = () => {
        const finalMime = rec.mimeType || "audio/webm";
        resolve(new Blob(audioChunksRef.current, { type: finalMime }));
      };
      rec.stream.getTracks().forEach((t) => t.stop());
      rec.stop();
    });

    try {
      const supabase = createClient();
      const rawMime = (blob.type || "audio/webm").split(";")[0].trim();
      const cleanAudioMime = rawMime.includes("mp4")
        ? "audio/mp4"
        : rawMime.includes("ogg")
          ? "audio/ogg"
          : "audio/webm";
      const ext = cleanAudioMime === "audio/mp4"
        ? "m4a"
        : cleanAudioMime === "audio/ogg"
          ? "ogg"
          : "webm";
      const filePath = `${currentUser.id}/voice-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(CHAT_BUCKET)
        .upload(filePath, blob, {
          contentType: cleanAudioMime,
          upsert: true,
        });

      if (uploadError) {
        setError(`Échec d'envoi vocal : ${uploadError.message}`);
        setSending(false);
        return;
      }

      const { data } = supabase.storage
        .from(CHAT_BUCKET)
        .getPublicUrl(filePath);
      await sendMessageRecord({
        message_type: "audio",
        media_url: data.publicUrl,
        audio_duration_sec: duration,
        content: replyQuote
          ? encodeRichContent({ quote: replyQuote, text: "Message vocal" })
          : "Message vocal",
      });
    } catch {
      setError("Erreur lors de l'envoi du message vocal.");
      setSending(false);
    }
  };

  const myStatusGroup = statusGroups.find((g) => g.userId === currentUser.id);

  return (
    <div className="mx-auto w-full max-w-6xl px-0 sm:px-4 sm:py-5">
      {/* Top Mode & Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#202c33] px-3 py-2.5 sm:rounded-t-2xl sm:border-x sm:border-t sm:px-4">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setWaMode("chats")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              waMode === "chats"
                ? "bg-[#00a884] text-white"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Discussions</span>
            {totalUnreadMessages > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-zinc-950">
                {totalUnreadMessages}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setWaMode("statuses")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              waMode === "statuses"
                ? "bg-[#00a884] text-white"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            <CircleDot className="h-3.5 w-3.5" />
            <span>Statuts 24h ({statuses.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {currentUser.isAdmin && (
            <button
              type="button"
              onClick={() => {
                setWaMode("chats");
                setNewChatOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Nouveau chat</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setNewStatusOpen(true)}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Publier statut
          </button>
        </div>
      </div>

      {/* Horizontal 24h WhatsApp Stories Ring Strip (always visible!) */}
      <div className="flex items-center gap-3 overflow-x-auto border-b border-white/10 bg-[#111b21] px-3 py-2.5 sm:border-x sm:px-4">
        <button
          type="button"
          onClick={() =>
            myStatusGroup ? openStoryGroup(myStatusGroup) : setNewStatusOpen(true)
          }
          className="flex shrink-0 flex-col items-center gap-1 cursor-pointer group"
        >
          <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#202c33] ring-2 ring-emerald-500/60 ring-offset-2 ring-offset-[#111b21] transition group-hover:scale-105">
            <span className="text-xs font-bold text-white">
              {currentUser.isAdmin ? "MK" : currentUser.name.slice(0, 2).toUpperCase()}
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setNewStatusOpen(true);
              }}
              title="Ajouter un statut"
              className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#00a884] text-white ring-2 ring-[#111b21]"
            >
              <Plus className="h-3 w-3" />
            </span>
          </div>
          <span className="max-w-[68px] truncate text-[10px] font-medium text-zinc-300">
            Mon statut
          </span>
        </button>

        {statusGroups
          .filter((g) => g.userId !== currentUser.id)
          .map((group) => {
            const allSeen = group.items.every((i) =>
              seenStatusIds.includes(i.id)
            );
            const lastItem = group.items[group.items.length - 1];
            const ringClass = allSeen
              ? "ring-zinc-600"
              : group.authorRole === "admin"
                ? "ring-amber-400"
                : "ring-[#00a884]";

            return (
              <button
                key={group.userId}
                type="button"
                onClick={() => openStoryGroup(group)}
                className="flex shrink-0 flex-col items-center gap-1 cursor-pointer group"
              >
                <div
                  className={`relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full ring-2 ${ringClass} ring-offset-2 ring-offset-[#111b21] transition group-hover:scale-105`}
                  style={{ backgroundColor: lastItem?.bg_color || "#005c4b" }}
                >
                  {lastItem?.media_url && !isVideoUrl(lastItem.media_url) ? (
                    <img
                      src={lastItem.media_url}
                      alt={group.authorName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-bold text-white">
                      {group.authorRole === "admin"
                        ? "MK"
                        : group.authorName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  {group.items.length > 1 && (
                    <span className="absolute bottom-0 right-0 rounded-full bg-black/75 px-1 text-[9px] font-bold text-amber-300">
                      {group.items.length}
                    </span>
                  )}
                </div>
                <span className="max-w-[74px] truncate text-[10px] font-medium text-zinc-200">
                  {group.authorRole === "admin" ? "M. Kanakomo" : group.authorName}
                </span>
              </button>
            );
          })}
      </div>

      {/* MAIN BODY: STATUSES TAB OR CHATS TAB */}
      {waMode === "statuses" ? (
        <div className="min-h-[68dvh] border-b sm:border-x sm:rounded-b-2xl border-white/10 bg-[#111b21] p-4 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/20 bg-[#202c33] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#00a884] text-white font-bold">
                {currentUser.isAdmin ? "MK" : currentUser.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  {myStatusGroup
                    ? `Mon statut (${myStatusGroup.items.length} publication${myStatusGroup.items.length > 1 ? "s" : ""})`
                    : "Ajouter à mon statut 24h"}
                </p>
                <p className="text-xs text-zinc-400">
                  Texte coloré, photo HD ou vidéo publicitaire visible pendant 24 heures
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {myStatusGroup && (
                <button
                  type="button"
                  onClick={() => openStoryGroup(myStatusGroup)}
                  className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                >
                  Voir mes statuts
                </button>
              )}
              <button
                type="button"
                onClick={() => setNewStatusOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00a884] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Nouveau statut
              </button>
            </div>
          </div>

          {/* Admin Statuses (Mohamed Kanakomo) */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Statuts Officiels — Mohamed Kanakomo
            </p>
            {statusGroups.filter((g) => g.authorRole === "admin").length === 0 ? (
              <p className="mt-2 text-xs text-zinc-400">
                Aucun statut publié par Mohamed Kanakomo dans les dernières 24h.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {statusGroups
                  .filter((g) => g.authorRole === "admin")
                  .flatMap((g) =>
                    g.items.map((st, idx) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setActiveStoryGroupUserId(g.userId);
                          setActiveStoryIndex(idx);
                          setStoryProgress(0);
                          setStoryPaused(false);
                          markStatusSeen(st.id);
                        }}
                        className="flex items-center gap-3.5 rounded-2xl border border-amber-500/30 bg-[#202c33] p-3.5 text-left transition hover:border-amber-400 cursor-pointer"
                      >
                        <div
                          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-amber-400 ring-offset-2 ring-offset-[#111b21]"
                          style={{ backgroundColor: st.bg_color }}
                        >
                          {st.media_url && !isVideoUrl(st.media_url) ? (
                            <img
                              src={st.media_url}
                              alt="Statut"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-xs font-bold text-white">
                              {isVideoUrl(st.media_url) ? "🎬" : "MK"}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-white">
                              Mohamed Kanakomo
                            </p>
                            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-zinc-300">
                            {st.content ||
                              (isVideoUrl(st.media_url)
                                ? "🎬 Vidéo statut 24h"
                                : "📷 Photo statut 24h")}
                          </p>
                          <p className="mt-0.5 text-[11px] text-amber-300/80">
                            {formatTime(st.created_at)} •{" "}
                            {formatRemainingHours(st.expires_at)}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
              </div>
            )}
          </div>

          {/* Client Statuses */}
          <div className="border-t border-white/10 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Statuts de la communauté clients
            </p>
            {statusGroups.filter((g) => g.authorRole !== "admin").length === 0 ? (
              <p className="mt-2 text-xs text-zinc-400">
                Partagez une photo, vidéo ou avis en cliquant sur « Nouveau statut ».
              </p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {statusGroups
                  .filter((g) => g.authorRole !== "admin")
                  .map((g) => {
                    const last = g.items[g.items.length - 1];
                    return (
                      <button
                        key={g.userId}
                        type="button"
                        onClick={() => openStoryGroup(g)}
                        className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#202c33] p-3.5 text-left transition hover:border-emerald-500/50 cursor-pointer"
                      >
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-[#00a884] ring-offset-2 ring-offset-[#111b21]"
                          style={{ backgroundColor: last.bg_color }}
                        >
                          {last.media_url && !isVideoUrl(last.media_url) ? (
                            <img
                              src={last.media_url}
                              alt="Statut"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <UserIcon className="h-5 w-5 text-white" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">
                            {g.authorName} ({g.items.length})
                          </p>
                          <p className="mt-0.5 truncate text-xs text-zinc-300">
                            {last.content ||
                              (isVideoUrl(last.media_url)
                                ? "🎬 Vidéo statut"
                                : "📷 Photo statut")}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {formatTime(last.created_at)} •{" "}
                            {formatRemainingHours(last.expires_at)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex h-[calc(100dvh-11.5rem)] min-h-[480px] sm:h-[72dvh] overflow-hidden sm:rounded-b-2xl border-b sm:border-x border-white/10 bg-[#0b141a] shadow-2xl">
          {/* Left Sidebar: Conversations (Admin only) */}
          {currentUser.isAdmin && (
            <aside
              className={`${
                mobileShowThread ? "hidden md:flex" : "flex"
              } w-full md:w-80 shrink-0 flex-col border-r border-white/10 bg-[#111b21]`}
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-[#202c33] px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      WhatsApp Admin
                    </p>
                    <p className="truncate text-[11px] text-emerald-400">
                      {conversations.length} client(s) • {totalUnreadMessages} non lu(s)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  title="Démarrer une nouvelle discussion"
                  className="rounded-lg bg-[#00a884]/20 p-2 text-emerald-300 hover:bg-[#00a884]/30 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2 border-b border-white/10 bg-[#111b21] px-3 py-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="search"
                    value={searchConv}
                    onChange={(e) => setSearchConv(e.target.value)}
                    placeholder="Rechercher un client..."
                    className="w-full rounded-lg bg-[#202c33] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConvFilter("all")}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                      convFilter === "all"
                        ? "bg-[#00a884] text-white"
                        : "bg-[#202c33] text-zinc-400 hover:text-white"
                    }`}
                  >
                    Toutes ({conversations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setConvFilter("unread")}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                      convFilter === "unread"
                        ? "bg-[#00a884] text-white"
                        : "bg-[#202c33] text-zinc-400 hover:text-white"
                    }`}
                  >
                    Non lues ({totalUnreadMessages})
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-white/5">
                {filteredConversations.length === 0 ? (
                  <div className="p-6 text-center space-y-3">
                    <p className="text-xs text-zinc-400">
                      Aucune discussion active.
                    </p>
                    <button
                      type="button"
                      onClick={() => setNewChatOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00a884] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Écrire à un client
                    </button>
                  </div>
                ) : (
                  filteredConversations.map((conv) => {
                    const isActive = conv.userId === activeConversationId;
                    return (
                      <button
                        key={conv.userId}
                        type="button"
                        onClick={() => {
                          setSelectedConversationId(conv.userId);
                          setMobileShowThread(true);
                        }}
                        className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition cursor-pointer ${
                          isActive ? "bg-[#2a3942]" : "hover:bg-[#202c33]"
                        }`}
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-700 text-sm font-bold text-white">
                          {conv.clientName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-white">
                              {conv.clientName}
                            </p>
                            {conv.lastMessage && (
                              <span
                                className={`shrink-0 text-[11px] ${
                                  conv.unreadCount > 0
                                    ? "font-bold text-[#00a884]"
                                    : "text-zinc-400"
                                }`}
                              >
                                {formatTime(conv.lastMessage.created_at)}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-zinc-400">
                              {conv.lastMessage
                                ? summarizeMessagePreview(
                                    conv.lastMessage.message_type,
                                    conv.lastMessage.content,
                                    conv.lastMessage.media_url
                                  )
                                : "Nouvelle conversation"}
                            </p>
                            {conv.unreadCount > 0 && (
                              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#00a884] px-1.5 text-[10px] font-bold text-zinc-950">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          {/* Right Panel: Active WhatsApp Thread */}
          <section
            className={`${
              currentUser.isAdmin && !mobileShowThread
                ? "hidden md:flex"
                : "flex"
            } min-w-0 flex-1 flex-col bg-[#0b141a]`}
          >
            {/* Chat Header */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#202c33] px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                {currentUser.isAdmin && (
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="rounded-lg p-1.5 text-zinc-300 hover:bg-white/10 md:hidden cursor-pointer"
                    aria-label="Retour aux discussions"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                )}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00a884] to-emerald-700 text-sm font-bold text-white">
                  {currentUser.isAdmin
                    ? (activeConversation?.clientName || "CL")
                        .slice(0, 2)
                        .toUpperCase()
                    : "MK"}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-bold text-white">
                      {currentUser.isAdmin
                        ? activeConversation?.clientName ||
                          "Sélectionnez un client"
                        : "Mohamed Kanakomo"}
                    </p>
                    {!currentUser.isAdmin && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                  </div>
                  <p className="truncate text-[11px] text-emerald-400">
                    {currentUser.isAdmin
                      ? activeConversation?.clientEmail ||
                        "Client Kanakomo Beauté • En direct"
                      : "Administrateur • En ligne • +223 64 27 29 18"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setThreadSearchOpen((v) => !v);
                    setThreadQuery("");
                  }}
                  title="Rechercher dans la discussion"
                  className="rounded-full p-2 text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
                {!currentUser.isAdmin && (
                  <a
                    href="https://wa.me/22364272918?text=Bonjour%20Mohamed%20Kanakomo"
                    target="_blank"
                    rel="noreferrer"
                    title="Appeler / Ouvrir sur WhatsApp Mobile (+223 64 27 29 18)"
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Appeler</span>
                  </a>
                )}
              </div>
            </div>

            {/* Thread Search Bar */}
            {threadSearchOpen && (
              <div className="flex items-center gap-2 border-b border-white/10 bg-[#111b21] px-4 py-2">
                <Search className="h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="search"
                  autoFocus
                  value={threadQuery}
                  onChange={(e) => setThreadQuery(e.target.value)}
                  placeholder="Rechercher un mot dans cette conversation..."
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setThreadSearchOpen(false);
                    setThreadQuery("");
                  }}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto px-2.5 py-4 sm:px-5 space-y-2 bg-[radial-gradient(circle_at_center,_rgba(0,168,132,0.06),_transparent_70%)]">
              {!activeConversationId ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-sm text-zinc-400 p-4">
                  <MessageCircle className="h-10 w-10 text-emerald-500/40" />
                  <p className="mt-3">
                    Sélectionnez un client à gauche ou cliquez sur « Nouveau chat ».
                  </p>
                  <button
                    type="button"
                    onClick={() => setNewChatOpen(true)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#00a884] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    Démarrer une conversation
                  </button>
                </div>
              ) : activeMessages.length === 0 ? (
                <div className="mx-auto max-w-md py-6 text-center space-y-4">
                  <div className="rounded-2xl border border-emerald-500/20 bg-[#111b21] p-5 text-sm text-zinc-300">
                    <p className="font-semibold text-white">
                      {threadQuery
                        ? "Aucun message ne correspond à votre recherche."
                        : "Discussion WhatsApp Directe sécurisée 🔒"}
                    </p>
                    {!threadQuery && (
                      <p className="mt-1.5 text-xs text-zinc-400">
                        Échangez par message texte, vocal (🎤), photo/vidéo (📷), fichier (📎) ou partagez une fiche produit (🛍️) avec{" "}
                        <strong className="text-emerald-400">
                          {currentUser.isAdmin
                            ? activeConversation?.clientName || "ce client"
                            : "Mohamed Kanakomo"}
                        </strong>
                        .
                      </p>
                    )}
                  </div>

                  {!currentUser.isAdmin && !threadQuery && (
                    <div className="flex flex-wrap justify-center gap-2">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() =>
                            void sendMessageRecord({
                              message_type: "text",
                              content: prompt,
                            })
                          }
                          className="rounded-full border border-emerald-500/30 bg-[#111b21] px-3.5 py-2 text-xs text-emerald-200 transition hover:bg-emerald-500/20 cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                activeMessages.map((msg, index) => {
                  const isMine = msg.sender_id === currentUser.id;
                  const parsed = parseRichContent(msg.content);
                  const prevMsg = index > 0 ? activeMessages[index - 1] : null;
                  const dayLabel = formatDayLabel(msg.created_at);
                  const showDaySeparator =
                    !prevMsg ||
                    formatDayLabel(prevMsg.created_at) !== dayLabel;
                  const mediaIsVideo = isVideoUrl(msg.media_url);

                  return (
                    <div key={msg.id} className="space-y-2">
                      {showDaySeparator && (
                        <div className="my-2 flex justify-center">
                          <span className="rounded-lg bg-[#182229] px-3 py-1 text-[11px] font-medium text-zinc-400 shadow">
                            {dayLabel}
                          </span>
                        </div>
                      )}

                      <div
                        className={`group flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`relative max-w-[88%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 text-sm shadow ${
                            isMine
                              ? "rounded-tr-sm bg-[#005c4b] text-white"
                              : "rounded-tl-sm bg-[#202c33] text-zinc-100"
                          }`}
                        >
                          {/* Sender & Hover Quick Actions (Reply / Delete) */}
                          <div className="mb-1 flex items-center justify-between gap-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                              {msg.sender_role === "admin"
                                ? "Mohamed Kanakomo (Admin)"
                                : msg.sender_name}
                            </p>
                            <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition">
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyQuote({
                                    author:
                                      msg.sender_role === "admin"
                                        ? "Mohamed Kanakomo"
                                        : msg.sender_name,
                                    snippet: summarizeMessagePreview(
                                      msg.message_type,
                                      msg.content,
                                      msg.media_url
                                    ),
                                  })
                                }
                                title="Répondre à ce message"
                                className="rounded p-0.5 hover:bg-black/25 cursor-pointer"
                              >
                                <Reply className="h-3.5 w-3.5" />
                              </button>
                              {(isMine || currentUser.isAdmin) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteMessage(msg.id)
                                  }
                                  title="Supprimer"
                                  className="rounded p-0.5 text-rose-300 hover:bg-black/25 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Quoted Reply Block */}
                          {parsed.quote && (
                            <div className="mb-2 rounded-lg border-l-4 border-amber-400 bg-black/25 px-2.5 py-1.5 text-xs">
                              <p className="font-bold text-amber-300">
                                {parsed.quote.isStatus
                                  ? `Statut 24h • ${parsed.quote.author}`
                                  : parsed.quote.author}
                              </p>
                              <p className="truncate opacity-80">
                                {parsed.quote.snippet}
                              </p>
                            </div>
                          )}

                          {/* Product Card Attachment */}
                          {parsed.product && (
                            <Link
                              href={`/products/${parsed.product.slug}`}
                              className="mb-2 flex items-center gap-3 rounded-xl border border-white/15 bg-black/30 p-2.5 transition hover:bg-black/45"
                            >
                              {parsed.product.imageUrl && (
                                <img
                                  src={parsed.product.imageUrl}
                                  alt={parsed.product.name}
                                  className="h-14 w-14 shrink-0 rounded-lg object-cover"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-white">
                                  {parsed.product.name}
                                </p>
                                <p className="mt-0.5 text-xs font-extrabold text-amber-300">
                                  {formatEur(parsed.product.priceCents)}
                                </p>
                                <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-emerald-300">
                                  Voir & commander <ExternalLink className="h-2.5 w-2.5" />
                                </span>
                              </div>
                            </Link>
                          )}

                          {/* Document / File Attachment */}
                          {parsed.fileAttachment && (
                            <a
                              href={parsed.fileAttachment.url}
                              target="_blank"
                              rel="noreferrer"
                              className="mb-1.5 flex items-center gap-2.5 rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs hover:bg-black/40"
                            >
                              <FileText className="h-5 w-5 shrink-0 text-amber-300" />
                              <span className="truncate font-medium">
                                {parsed.fileAttachment.name}
                              </span>
                            </a>
                          )}

                          {/* Image or Video Attachment */}
                          {msg.message_type === "image" && msg.media_url && (
                            <div className="mb-1.5 overflow-hidden rounded-xl">
                              {mediaIsVideo ? (
                                <video
                                  src={msg.media_url}
                                  controls
                                  playsInline
                                  className="max-h-72 w-full rounded-xl bg-black"
                                />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxImage(msg.media_url!)
                                  }
                                  className="block w-full cursor-zoom-in"
                                >
                                  <img
                                    src={msg.media_url}
                                    alt="Photo partagée"
                                    className="max-h-64 w-full rounded-xl object-cover"
                                  />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Voice Message */}
                          {msg.message_type === "audio" && msg.media_url && (
                            <VoicePlayer
                              src={msg.media_url}
                              durationSec={msg.audio_duration_sec}
                            />
                          )}

                          {/* Text Body */}
                          {parsed.text &&
                            !(
                              msg.message_type === "audio" &&
                              parsed.text === "Message vocal"
                            ) &&
                            !(
                              msg.message_type === "image" &&
                              (parsed.text === "Photo" || parsed.text === "Vidéo")
                            ) && (
                              <p
                                className={`whitespace-pre-wrap break-words leading-relaxed ${
                                  parsed.text === DELETED_MSG_TEXT
                                    ? "italic opacity-70 text-xs"
                                    : ""
                                }`}
                              >
                                {parsed.text}
                              </p>
                            )}

                          {/* Timestamp & True Read Receipt Double Checkmarks */}
                          <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-75">
                            <span>{formatTime(msg.created_at)}</span>
                            {isMine && (
                              <span
                                title={
                                  msg.is_read ? "Lu" : "Envoyé / Distribué"
                                }
                              >
                                <CheckCheck
                                  className={`h-3.5 w-3.5 ${
                                    msg.is_read
                                      ? "text-sky-300"
                                      : "text-zinc-300/70"
                                  }`}
                                />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {error && (
              <div className="flex items-center justify-between gap-2 border-t border-rose-500/30 bg-rose-950/80 px-4 py-2 text-xs text-rose-200">
                <span className="break-words">{error}</span>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="text-rose-300 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Active Reply Preview Banner */}
            {replyQuote && (
              <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#182229] px-4 py-2 text-xs">
                <div className="min-w-0 border-l-4 border-amber-400 pl-2.5">
                  <p className="font-bold text-amber-300">
                    Réponse à {replyQuote.author}
                  </p>
                  <p className="truncate text-zinc-300">{replyQuote.snippet}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyQuote(null)}
                  className="rounded-lg p-1 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Quick Emoji Bar */}
            {emojiOpen && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 bg-[#182229] px-3 py-2">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setText((prev) => prev + em)}
                    className="rounded-lg p-1.5 text-lg hover:bg-white/10 cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {/* Composer Bar */}
            {activeConversationId && (
              <div className="border-t border-white/10 bg-[#202c33] px-2.5 py-2 sm:px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
                {recording ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#111b21] px-3 py-2.5">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-400 min-w-0">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500 animate-ping" />
                      <span className="truncate">
                        Vocal… {formatDuration(recordSeconds)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={cancelVoiceRecording}
                        className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-rose-400 cursor-pointer"
                        title="Annuler"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void finishAndSendVoice()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#00a884] px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        <Square className="h-3 w-3 fill-current" />
                        Envoyer
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendText}
                    className="flex items-center gap-1 sm:gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => setEmojiOpen((v) => !v)}
                      title="Emojis"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-amber-300 cursor-pointer"
                    >
                      <Smile className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      disabled={uploadingMedia || sending}
                      onClick={() => mediaInputRef.current?.click()}
                      title="Envoyer photo ou vidéo"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      {uploadingMedia ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ImageIcon className="h-5 w-5" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={uploadingMedia || sending}
                      onClick={() => cameraInputRef.current?.click()}
                      title="Prendre une photo (Caméra)"
                      className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setProductModalOpen(true)}
                      title="Partager un produit de la boutique"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                    >
                      <ShoppingBag className="h-4 w-4" />
                    </button>

                    {/* Hidden File Inputs */}
                    <input
                      ref={mediaInputRef}
                      type="file"
                      accept={currentUser.isAdmin ? "image/*,video/mp4,video/webm" : "image/*"}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleMediaUpload(f);
                        e.target.value = "";
                      }}
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleMediaUpload(f);
                        e.target.value = "";
                      }}
                    />

                    <input
                      type="text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Message..."
                      className="min-w-0 flex-1 rounded-full border border-white/10 bg-[#2a3942] px-3.5 py-2 text-sm text-white placeholder:text-zinc-400 focus:border-[#00a884] focus:outline-none"
                    />

                    {text.trim() ? (
                      <button
                        type="submit"
                        disabled={sending}
                        aria-label="Envoyer"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white transition hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        {sending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={() => void startVoiceRecording()}
                        aria-label="Enregistrer un message vocal"
                        title="Enregistrer un message vocal"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white transition hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        <Mic className="h-5 w-5" />
                      </button>
                    )}
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* FULLSCREEN MULTI-SLIDE WHATSAPP STORY VIEWER */}
      {viewingStatus && activeStoryGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-2 sm:p-4 backdrop-blur"
          onClick={() => setActiveStoryGroupUserId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[92dvh] max-h-[820px] w-full max-w-md flex-col justify-between overflow-hidden rounded-3xl border border-white/15 shadow-2xl"
            style={{ backgroundColor: viewingStatus.bg_color }}
          >
            {/* Top Segmented Progress Bar + Author Header */}
            <div className="z-20 bg-gradient-to-b from-black/75 via-black/40 to-transparent p-3.5 space-y-2.5">
              <div className="flex gap-1.5">
                {activeStoryGroup.items.map((st, idx) => {
                  const widthPct =
                    idx < activeStoryIndex
                      ? 100
                      : idx === activeStoryIndex
                        ? isVideoUrl(viewingStatus.media_url)
                          ? 100
                          : storyProgress
                        : 0;
                  return (
                    <div
                      key={st.id}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
                    >
                      <div
                        className="h-full bg-white transition-all duration-100"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-white">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold flex items-center gap-1.5">
                    {activeStoryGroup.authorName}
                    {activeStoryGroup.authorRole === "admin" && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
                    )}
                  </p>
                  <p className="text-[11px] text-zinc-200/80">
                    {formatTime(viewingStatus.created_at)} •{" "}
                    {formatRemainingHours(viewingStatus.expires_at)} (
                    {activeStoryIndex + 1}/{activeStoryGroup.items.length})
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {!isVideoUrl(viewingStatus.media_url) && (
                    <button
                      type="button"
                      onClick={() => setStoryPaused((p) => !p)}
                      className="rounded-lg p-1.5 text-white hover:bg-white/15 cursor-pointer"
                      title={storyPaused ? "Reprendre" : "Pause"}
                    >
                      {storyPaused ? (
                        <Play className="h-4 w-4" />
                      ) : (
                        <Pause className="h-4 w-4" />
                      )}
                    </button>
                  )}
                  {(viewingStatus.user_id === currentUser.id ||
                    currentUser.isAdmin) && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteStatus(viewingStatus.id)}
                      className="rounded-lg p-1.5 text-rose-300 hover:bg-white/15 cursor-pointer"
                      title="Supprimer ce statut"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveStoryGroupUserId(null)}
                    className="rounded-lg p-1.5 text-white hover:bg-white/15 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Center Story Content + Left/Right Prev/Next Controls */}
            <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4">
              {activeStoryIndex > 0 && (
                <button
                  type="button"
                  onClick={() => advanceStory(-1)}
                  className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/70 cursor-pointer"
                  aria-label="Statut précédent"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {activeStoryIndex < activeStoryGroup.items.length - 1 && (
                <button
                  type="button"
                  onClick={() => advanceStory(1)}
                  className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/70 cursor-pointer"
                  aria-label="Statut suivant"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              {viewingStatus.media_url && (
                <div className="flex max-h-[55dvh] w-full items-center justify-center">
                  {isVideoUrl(viewingStatus.media_url) ? (
                    <video
                      key={viewingStatus.id}
                      src={viewingStatus.media_url}
                      autoPlay
                      playsInline
                      controls
                      onEnded={() => advanceStory(1)}
                      className="max-h-[54dvh] w-full rounded-2xl bg-black object-contain"
                    />
                  ) : (
                    <img
                      src={viewingStatus.media_url}
                      alt="Statut"
                      className="max-h-[54dvh] w-full rounded-2xl object-contain"
                    />
                  )}
                </div>
              )}

              {viewingStatus.content && (
                <div
                  className={`${
                    viewingStatus.media_url
                      ? "mt-3 rounded-2xl bg-black/55 px-4 py-2.5 text-sm"
                      : "px-6 text-xl sm:text-2xl font-bold"
                  } max-w-full break-words text-center leading-relaxed text-white`}
                >
                  {viewingStatus.content}
                </div>
              )}
            </div>

            {/* Bottom Status Reply & Quick Emoji Reactions */}
            {viewingStatus.user_id !== currentUser.id ? (
              <div
                onFocus={() => setStoryPaused(true)}
                className="z-20 bg-gradient-to-t from-black/85 via-black/60 to-transparent p-3.5 space-y-2.5"
              >
                <div className="flex justify-center gap-2">
                  {STATUS_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      disabled={statusReplySending}
                      onClick={() => void handleReplyToStatus(emoji)}
                      className="rounded-full bg-white/15 px-2.5 py-1 text-base transition hover:scale-110 hover:bg-white/25 cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleReplyToStatus(statusReplyText);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={statusReplyText}
                    onChange={(e) => setStatusReplyText(e.target.value)}
                    placeholder={`Répondre au statut de ${activeStoryGroup.authorName}...`}
                    className="min-w-0 flex-1 rounded-full border border-white/20 bg-black/50 px-4 py-2 text-xs text-white placeholder:text-zinc-300 focus:border-[#00a884] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={statusReplySending || !statusReplyText.trim()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white disabled:opacity-40 cursor-pointer"
                  >
                    {statusReplySending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-3 text-center text-[11px] text-white/70 bg-black/30">
                Votre statut est visible par tous les utilisateurs pendant 24h
              </div>
            )}
          </div>
        </div>
      )}

      {/* PUBLISH NEW STATUS MODAL (Text + Photo + Video!) */}
      {newStatusOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[#111b21] p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-bold text-white">
                Publier un statut WhatsApp (24h)
              </h2>
              <button
                type="button"
                onClick={() => setNewStatusOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePublishStatus} className="mt-4 space-y-4">
              {/* Live Mini Preview */}
              <div
                className="flex min-h-32 items-center justify-center rounded-2xl p-4 text-center text-sm font-bold text-white transition"
                style={{ backgroundColor: newStatusColor }}
              >
                {newStatusText.trim() ||
                  (newStatusFile
                    ? `📎 ${newStatusFile.name}`
                    : "Aperçu de votre statut 24h...")}
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">
                  Texte / Légende du statut
                </label>
                <textarea
                  rows={3}
                  value={newStatusText}
                  onChange={(e) => setNewStatusText(e.target.value)}
                  placeholder="Annoncez une promo, une pommade karité, un arrivage..."
                  className="w-full rounded-xl border border-white/10 bg-[#202c33] p-3 text-sm text-white focus:border-[#00a884] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">
                  {currentUser.isAdmin
                    ? "Photo ou Vidéo (MP4 / WebM / JPG / PNG — optionnel)"
                    : "Photo du statut (JPG / PNG / WebP — optionnel)"}
                </label>
                <input
                  type="file"
                  accept={
                    currentUser.isAdmin
                      ? "image/*,video/mp4,video/webm"
                      : "image/*"
                  }
                  onChange={(e) =>
                    setNewStatusFile(e.target.files?.[0] ?? null)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#202c33] p-2 text-xs text-zinc-300"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">
                  Couleur d&apos;arrière-plan
                </label>
                <div className="flex flex-wrap gap-2">
                  {STATUS_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewStatusColor(c)}
                      style={{ backgroundColor: c }}
                      className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                        newStatusColor === c
                          ? "border-white scale-110"
                          : "border-transparent"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewStatusOpen(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={
                    publishingStatus ||
                    (!newStatusText.trim() && !newStatusFile)
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00a884] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                >
                  {publishingStatus && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Publier pour 24h
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHARE PRODUCT IN CHAT MODAL */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm"
          onClick={() => setProductModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111b21] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-amber-400" />
                Partager un produit dans la discussion
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-white/10 px-4 py-2.5">
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Rechercher une pommade, parfum, huile..."
                className="w-full rounded-xl border border-white/10 bg-[#202c33] px-3.5 py-2 text-xs text-white focus:border-[#00a884] focus:outline-none"
              />
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-white/5 p-2">
              {filteredProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void handleSendProductCard(p)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl p-2.5 text-left hover:bg-[#202c33] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-amber-300 font-semibold">
                        {formatEur(p.price_cents)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#00a884] px-2.5 py-1 text-[11px] font-semibold text-white">
                    Envoyer
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN NEW CONVERSATION CLIENT DIRECTORY MODAL */}
      {currentUser.isAdmin && newChatOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm"
          onClick={() => setNewChatOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[80dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111b21] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-emerald-400" />
                Démarrer une discussion avec un client
              </h2>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-white/5 p-3">
              {Object.values(manualClientMap).length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-400">
                  Dès qu&apos;un client crée un compte ou passe commande, il apparaît ici pour que vous puissiez lui écrire en 1 clic.
                </p>
              ) : (
                Object.values(manualClientMap).map((client) => (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      setManualClientMap((prev) => ({
                        ...prev,
                        [client.id]: client,
                      }));
                      setSelectedConversationId(client.id);
                      setMobileShowThread(true);
                      setNewChatOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left hover:bg-[#202c33] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {client.name}
                      </p>
                      <p className="truncate text-xs text-zinc-400">
                        {client.email}
                        {client.phone ? ` • ${client.phone}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#00a884]/20 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                      Discuter
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULLSCREEN IMAGE LIGHTBOX */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Aperçu plein écran"
            className="max-h-[90dvh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
