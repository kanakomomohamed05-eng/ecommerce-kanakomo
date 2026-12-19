"use client";

import { useRef, useState } from "react";
import { Upload, Loader2, Image as ImageIcon, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface ProductImageUploadProps {
  value: string;
  onChange: (url: string) => void;
}

const BUCKET = "shop-products";

export function ProductImageUpload({
  value,
  onChange,
}: ProductImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedOk, setUploadedOk] = useState(false);

  const uploadFile = async (file: File) => {
    setError(null);
    setUploadedOk(false);

    if (!file.type.startsWith("image/")) {
      setError("Veuillez sélectionner une image (JPG, PNG, WebP ou AVIF).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("L'image ne doit pas dépasser 5 Mo.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `products/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) {
        setError(`Échec de l'upload : ${uploadError.message}`);
        setUploading(false);
        return;
      }

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);
      onChange(data.publicUrl);
      setUploadedOk(true);
    } catch {
      setError("Erreur réseau lors de l'envoi de l'image.");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  return (
    <div className="space-y-2.5">
      <label className="block text-xs text-zinc-400">
        Image produit (Upload Supabase Storage ou URL) *
      </label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-4 transition sm:flex-row ${
          dragActive
            ? "border-orange-500 bg-orange-500/10"
            : "border-white/15 bg-zinc-900/70"
        }`}
      >
        {value ? (
          <img
            src={value}
            alt="Aperçu produit"
            className="h-20 w-20 shrink-0 rounded-xl object-cover border border-white/10"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-zinc-950 text-zinc-600">
            <ImageIcon className="h-7 w-7" />
          </div>
        )}

        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs font-medium text-zinc-200">
            Glissez-déposez une image ici ou choisissez un fichier
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            JPG, PNG, WebP ou AVIF • Max 5 Mo • Hébergé sur Supabase Storage
          </p>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/40 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/25 disabled:opacity-50 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Envoi en cours...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  Importer une image
                </>
              )}
            </button>

            {uploadedOk && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Image enregistrée
              </span>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void uploadFile(file);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <input
        type="url"
        required
        value={value}
        onChange={(e) => {
          setUploadedOk(false);
          onChange(e.target.value);
        }}
        placeholder="https://..."
        className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-300 placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
      />

      {error && (
        <p className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
