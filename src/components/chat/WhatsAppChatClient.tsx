"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ShopMessage } from "@/types/shop";

interface WhatsAppChatClientProps {
  currentUser: {
    id: string;
    name: string;
    email: string;
    isAdmin: boolean;
  };
  initialMessages: ShopMessage[];
}

interface ConversationSummary {
  userId: string;
  clientName: string;
  lastMessage: ShopMessage;
  messageCount: number;
}

const CHAT_BUCKET = "shop-chat-media";

const QUICK_PROMPTS = [
  "Bonjour Mohamed, je cherche une pommade au beurre de karité.",
  "Quels sont les délais de livraison ?",
  "Je souhaite payer en Francs CFA, comment faire ?",
];

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatDuration(sec: number | null): string {
  if (!sec || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export function WhatsAppChatClient({
  currentUser,
  initialMessages,
}: WhatsAppChatClientProps) {
  const [messages, setMessages] = useState<ShopMessage[]>(initialMessages);
  const [selectedConversationId, setSelectedConversationId] = useState<string>(
    currentUser.isAdmin ? "" : currentUser.id
  );
  const [mobileShowThread, setMobileShowThread] = useState(
    !currentUser.isAdmin
  );

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Build conversations list for Admin
  const conversations = useMemo<ConversationSummary[]>(() => {
    const map = new Map<string, ConversationSummary>();
    for (const msg of messages) {
      const existing = map.get(msg.conversation_user_id);
      const clientName =
        msg.sender_role === "client"
          ? msg.sender_name
          : existing?.clientName || "Client";
      if (!existing) {
        map.set(msg.conversation_user_id, {
          userId: msg.conversation_user_id,
          clientName,
          lastMessage: msg,
          messageCount: 1,
        });
      } else {
        existing.clientName =
          msg.sender_role === "client" ? msg.sender_name : existing.clientName;
        existing.lastMessage = msg;
        existing.messageCount += 1;
      }
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        new Date(b.lastMessage.created_at).getTime() -
        new Date(a.lastMessage.created_at).getTime()
    );
  }, [messages]);

  const activeConversationId = currentUser.isAdmin
    ? selectedConversationId || conversations[0]?.userId || ""
    : currentUser.id;

  const activeMessages = useMemo(
    () =>
      messages.filter((m) => m.conversation_user_id === activeConversationId),
    [messages, activeConversationId]
  );

  const activeConversation = conversations.find(
    (c) => c.userId === activeConversationId
  );

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, activeConversationId]);

  // Live polling + Realtime subscription
  useEffect(() => {
    const supabase = createClient();

    const refreshMessages = async () => {
      let query = supabase
        .from("shop_messages")
        .select("*")
        .order("created_at", { ascending: true });
      if (!currentUser.isAdmin) {
        query = query.eq("conversation_user_id", currentUser.id);
      }
      const { data } = await query;
      if (data) {
        setMessages(data as ShopMessage[]);
      }
    };

    const channel = supabase
      .channel("shop_messages_live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "shop_messages" },
        () => {
          void refreshMessages();
        }
      )
      .subscribe();

    const poll = setInterval(() => {
      void refreshMessages();
    }, 5000);

    return () => {
      clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [currentUser.id, currentUser.isAdmin]);

  const sendMessageRecord = async (payload: {
    message_type: "text" | "audio" | "image";
    content?: string | null;
    media_url?: string | null;
    audio_duration_sec?: number | null;
  }) => {
    if (!activeConversationId) return;
    setSending(true);
    setError(null);

    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("shop_messages")
      .insert({
        conversation_user_id: activeConversationId,
        sender_id: currentUser.id,
        sender_name: currentUser.isAdmin
          ? "Mohamed Kanakomo"
          : currentUser.name,
        sender_role: currentUser.isAdmin ? "admin" : "client",
        message_type: payload.message_type,
        content: payload.content ?? null,
        media_url: payload.media_url ?? null,
        audio_duration_sec: payload.audio_duration_sec ?? null,
      })
      .select()
      .single();

    if (insertError) {
      setError(`Impossible d'envoyer le message : ${insertError.message}`);
    } else if (data) {
      setMessages((prev) => [...prev, data as ShopMessage]);
    }
    setSending(false);
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !activeConversationId) return;
    setText("");
    await sendMessageRecord({ message_type: "text", content: trimmed });
  };

  const handleImageUpload = async (file: File) => {
    if (!activeConversationId) return;
    if (!file.type.startsWith("image/")) {
      setError("Veuillez choisir une image (JPG, PNG, WebP).");
      return;
    }
    setUploadingImage(true);
    setError(null);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${currentUser.id}/img-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(CHAT_BUCKET)
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        setError(`Échec d'envoi photo : ${uploadError.message}`);
        setUploadingImage(false);
        return;
      }

      const { data } = supabase.storage.from(CHAT_BUCKET).getPublicUrl(filePath);
      await sendMessageRecord({
        message_type: "image",
        media_url: data.publicUrl,
        content: file.name,
      });
    } catch {
      setError("Erreur lors de l'envoi de l'image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const startVoiceRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "L'enregistrement vocal nécessite un navigateur moderne en HTTPS (ou localhost)."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";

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
        "Accès au microphone refusé. Autorisez le micro dans votre navigateur pour envoyer un message vocal."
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
      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      const filePath = `${currentUser.id}/voice-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(CHAT_BUCKET)
        .upload(filePath, blob, {
          contentType: blob.type || "audio/webm",
          upsert: true,
        });

      if (uploadError) {
        setError(`Échec d'envoi du message vocal : ${uploadError.message}`);
        setSending(false);
        return;
      }

      const { data } = supabase.storage.from(CHAT_BUCKET).getPublicUrl(filePath);
      await sendMessageRecord({
        message_type: "audio",
        media_url: data.publicUrl,
        audio_duration_sec: duration,
        content: "Message vocal",
      });
    } catch {
      setError("Erreur lors de l'envoi du message vocal.");
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-0 sm:px-4 sm:py-6">
      <div className="flex h-[calc(100dvh-4.5rem)] sm:h-[78dvh] overflow-hidden sm:rounded-2xl border-y sm:border border-white/10 bg-[#0b141a] shadow-2xl">
        {/* Left Sidebar: Conversations (Admin only) */}
        {currentUser.isAdmin && (
          <aside
            className={`${
              mobileShowThread ? "hidden md:flex" : "flex"
            } w-full md:w-80 shrink-0 flex-col border-r border-white/10 bg-[#111b21]`}
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-[#202c33] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00a884] text-white">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">
                    WhatsApp Admin
                  </p>
                  <p className="text-[11px] text-emerald-400">
                    Mohamed Kanakomo • {conversations.length} discussion(s)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/5">
              {conversations.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-400">
                  Aucune discussion client pour le moment. Dès qu&apos;un client
                  vous écrira, la conversation apparaîtra ici.
                </div>
              ) : (
                conversations.map((conv) => {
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
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-700 text-zinc-200">
                        <UserIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-white">
                            {conv.clientName}
                          </p>
                          <span className="text-[11px] text-zinc-400">
                            {formatTime(conv.lastMessage.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-zinc-400">
                          {conv.lastMessage.message_type === "audio"
                            ? "🎤 Message vocal"
                            : conv.lastMessage.message_type === "image"
                              ? "📷 Photo"
                              : conv.lastMessage.content}
                        </p>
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
          } flex-1 flex-col bg-[#0b141a]`}
        >
          {/* Chat Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#202c33] px-4 py-3">
            <div className="flex items-center gap-3">
              {currentUser.isAdmin && (
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="rounded-lg p-1.5 text-zinc-300 hover:bg-white/10 md:hidden cursor-pointer"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#00a884] to-emerald-700 text-white font-bold">
                {currentUser.isAdmin ? (
                  <UserIcon className="h-5 w-5" />
                ) : (
                  "MK"
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-bold text-white">
                    {currentUser.isAdmin
                      ? activeConversation?.clientName || "Sélectionnez un client"
                      : "Mohamed Kanakomo"}
                  </p>
                  {!currentUser.isAdmin && (
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  )}
                </div>
                <p className="text-[11px] text-emerald-400">
                  {currentUser.isAdmin
                    ? "Client Kanakomo Beauté"
                    : "Administrateur • En ligne (Texte, Vocal & Photo)"}
                </p>
              </div>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 space-y-2.5 bg-[radial-gradient(circle_at_center,_rgba(0,168,132,0.05),_transparent_70%)]">
            {!activeConversationId ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-sm text-zinc-400">
                <MessageCircle className="h-10 w-10 text-emerald-500/40" />
                <p className="mt-3">
                  Sélectionnez une discussion client à gauche pour répondre.
                </p>
              </div>
            ) : activeMessages.length === 0 ? (
              <div className="mx-auto max-w-md py-8 text-center">
                <div className="rounded-2xl border border-emerald-500/20 bg-[#111b21] p-5 text-sm text-zinc-300">
                  <p className="font-semibold text-white">
                    Bienvenue sur l&apos;espace WhatsApp Kanakomo Beauté 👋
                  </p>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Discutez directement avec{" "}
                    <strong className="text-emerald-400">Mohamed Kanakomo</strong>{" "}
                    par message écrit, message vocal (🎤) ou photo (📷).
                  </p>
                </div>

                {!currentUser.isAdmin && (
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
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
              activeMessages.map((msg) => {
                const isMine = msg.sender_id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 text-sm shadow ${
                        isMine
                          ? "rounded-tr-sm bg-[#005c4b] text-white"
                          : "rounded-tl-sm bg-[#202c33] text-zinc-100"
                      }`}
                    >
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider opacity-75">
                        {msg.sender_role === "admin"
                          ? "Mohamed Kanakomo (Admin)"
                          : msg.sender_name}
                      </p>

                      {msg.message_type === "image" && msg.media_url && (
                        <a
                          href={msg.media_url}
                          target="_blank"
                          rel="noreferrer"
                          className="block mb-1.5 overflow-hidden rounded-xl"
                        >
                          <img
                            src={msg.media_url}
                            alt="Image partagée"
                            className="max-h-64 w-full rounded-xl object-cover"
                          />
                        </a>
                      )}

                      {msg.message_type === "audio" && msg.media_url && (
                        <div className="my-1 space-y-1">
                          <audio
                            controls
                            src={msg.media_url}
                            className="h-9 w-56 sm:w-64"
                          />
                          <p className="text-[11px] opacity-75">
                            🎤 Message vocal ({formatDuration(msg.audio_duration_sec)})
                          </p>
                        </div>
                      )}

                      {msg.message_type === "text" && msg.content && (
                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                          {msg.content}
                        </p>
                      )}

                      <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70">
                        <span>{formatTime(msg.created_at)}</span>
                        {isMine && <CheckCheck className="h-3.5 w-3.5 text-sky-300" />}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {error && (
            <div className="border-t border-rose-500/30 bg-rose-950/70 px-4 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Composer Bar */}
          {activeConversationId && (
            <div className="border-t border-white/10 bg-[#202c33] px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))]">
              {recording ? (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-[#111b21] px-4 py-2.5">
                  <div className="flex items-center gap-2.5 text-sm text-rose-400 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
                    Enregistrement vocal… {formatDuration(recordSeconds)}
                  </div>
                  <div className="flex items-center gap-2">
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
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00a884] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Envoyer vocal
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSendText}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    disabled={uploadingImage || sending}
                    onClick={() => fileInputRef.current?.click()}
                    title="Envoyer une photo"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <ImageIcon className="h-5 w-5" />
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleImageUpload(file);
                      e.target.value = "";
                    }}
                  />

                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Écrire un message..."
                    className="flex-1 rounded-full border border-white/10 bg-[#2a3942] px-4 py-2.5 text-sm text-white placeholder:text-zinc-400 focus:border-[#00a884] focus:outline-none"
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
    </div>
  );
}
