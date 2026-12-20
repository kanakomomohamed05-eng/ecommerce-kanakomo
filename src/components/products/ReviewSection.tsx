"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Loader2, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/format";
import type { ShopReview } from "@/types/shop";

interface ReviewSectionProps {
  productId: string;
  productSlug: string;
  initialReviews: ShopReview[];
  user: { id: string; name: string } | null;
}

export function ReviewSection({
  productId,
  productSlug,
  initialReviews,
  user,
}: ReviewSectionProps) {
  const router = useRouter();
  const [reviews, setReviews] = useState<ShopReview[]>(initialReviews);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("shop_reviews")
      .insert({
        product_id: productId,
        user_id: user.id,
        author_name: user.name,
        rating,
        comment: comment.trim(),
      })
      .select()
      .single();

    if (insertError) {
      setError("Impossible de publier votre avis. Réessayez.");
      setSubmitting(false);
      return;
    }

    setReviews((prev) => [data as ShopReview, ...prev]);
    setComment("");
    setRating(5);
    setSubmitting(false);
    router.refresh();
  };

  return (
    <section className="mt-16 border-t border-white/10 pt-12">
      <h2 className="flex items-center gap-2 text-xl font-bold text-white">
        <MessageSquare className="h-5 w-5 text-orange-400" />
        Avis clients ({reviews.length})
      </h2>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form */}
        <div className="min-w-0 lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6">
            <h3 className="text-base font-semibold text-white">
              Donner votre avis
            </h3>
            {!user ? (
              <div className="mt-3 text-sm text-zinc-400">
                <p>Connectez-vous pour partager votre expérience sur ce produit.</p>
                <Link
                  href={`/login?next=/products/${productSlug}`}
                  className="mt-4 inline-flex rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-400"
                >
                  Se connecter
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {error && (
                  <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    {error}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-400">
                    Note
                  </label>
                  <div className="mt-1.5 flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            n <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-zinc-600"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400">
                    Commentaire
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Qualité, autonomie, livraison..."
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950 p-3 text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Publier mon avis
                </button>
              </form>
            )}
          </div>
        </div>

        {/* List */}
        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
              Soyez le premier à laisser un avis sur ce produit.
            </div>
          ) : (
            reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/50 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    {review.author_name}
                  </p>
                  <span className="text-xs text-zinc-500">
                    {formatDate(review.created_at)}
                  </span>
                </div>
                <div className="mt-1 flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${
                        n <= review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-700"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-2.5 text-sm text-zinc-300">{review.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
