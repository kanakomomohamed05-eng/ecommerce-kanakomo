export interface ParsedQuote {
  author: string;
  snippet: string;
  isStatus?: boolean;
}

export interface ParsedProductCard {
  slug: string;
  name: string;
  priceCents: number;
  imageUrl: string;
}

export interface ParsedRichMessage {
  quote: ParsedQuote | null;
  product: ParsedProductCard | null;
  fileAttachment: { name: string; url: string } | null;
  text: string;
}

const QUOTE_RE = /^\[\[QUOTE:(status|msg)\|([^|\]]+)\|([^\]]*)\]\]\n?/;
const PRODUCT_RE = /^\[\[PRODUCT:([^|\]]+)\|([^|\]]+)\|(\d+)\|([^\]]*)\]\]\n?/;
const FILE_RE = /^\[\[FILE:([^|\]]+)\|([^\]]+)\]\]\n?/;

function sanitizeField(val: string): string {
  return val.replace(/[|\[\]\r\n]/g, " ").trim();
}

export function encodeRichContent(params: {
  text?: string;
  quote?: ParsedQuote | null;
  product?: ParsedProductCard | null;
  fileAttachment?: { name: string; url: string } | null;
}): string {
  const parts: string[] = [];

  if (params.quote) {
    const kind = params.quote.isStatus ? "status" : "msg";
    parts.push(
      `[[QUOTE:${kind}|${sanitizeField(params.quote.author)}|${sanitizeField(params.quote.snippet).slice(0, 120)}]]`
    );
  }

  if (params.product) {
    parts.push(
      `[[PRODUCT:${sanitizeField(params.product.slug)}|${sanitizeField(params.product.name)}|${Math.round(params.product.priceCents)}|${sanitizeField(params.product.imageUrl)}]]`
    );
  }

  if (params.fileAttachment) {
    parts.push(
      `[[FILE:${sanitizeField(params.fileAttachment.name)}|${params.fileAttachment.url.trim()}]]`
    );
  }

  if (params.text?.trim()) {
    parts.push(params.text.trim());
  }

  return parts.join("\n");
}

export function parseRichContent(raw: string | null | undefined): ParsedRichMessage {
  let rest = (raw ?? "").trim();
  let quote: ParsedQuote | null = null;
  let product: ParsedProductCard | null = null;
  let fileAttachment: { name: string; url: string } | null = null;

  const qMatch = rest.match(QUOTE_RE);
  if (qMatch) {
    quote = {
      isStatus: qMatch[1] === "status",
      author: qMatch[2],
      snippet: qMatch[3],
    };
    rest = rest.slice(qMatch[0].length).trim();
  }

  const pMatch = rest.match(PRODUCT_RE);
  if (pMatch) {
    product = {
      slug: pMatch[1],
      name: pMatch[2],
      priceCents: Number(pMatch[3]) || 0,
      imageUrl: pMatch[4],
    };
    rest = rest.slice(pMatch[0].length).trim();
  }

  const fMatch = rest.match(FILE_RE);
  if (fMatch) {
    fileAttachment = {
      name: fMatch[1],
      url: fMatch[2],
    };
    rest = rest.slice(fMatch[0].length).trim();
  }

  return {
    quote,
    product,
    fileAttachment,
    text: rest,
  };
}

export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const clean = url.split("?")[0].toLowerCase();
  return (
    clean.endsWith(".mp4") ||
    clean.endsWith(".webm") ||
    clean.endsWith(".mov") ||
    clean.endsWith(".m4v")
  );
}

export function summarizeMessagePreview(
  messageType: "text" | "audio" | "image",
  content: string | null,
  mediaUrl?: string | null
): string {
  if (messageType === "audio") return "🎤 Message vocal";
  if (messageType === "image") {
    if (isVideoUrl(mediaUrl)) return "🎬 Vidéo";
    return "📷 Photo";
  }
  const parsed = parseRichContent(content);
  if (parsed.product) {
    return `🛍️ ${parsed.product.name}`;
  }
  if (parsed.fileAttachment) {
    return `📎 ${parsed.fileAttachment.name}`;
  }
  return parsed.text || "Message";
}
