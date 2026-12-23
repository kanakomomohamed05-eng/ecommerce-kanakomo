"use client";

import Link from "next/link";
import { ShoppingBag, Star, Heart, Eye } from "lucide-react";
import type { ShopProduct } from "@/types/shop";
import { discountPercent } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useCurrency } from "@/context/CurrencyContext";

interface ProductCardProps {
  product: ShopProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useWishlist();
  const { formatEur } = useCurrency();
  const fav = isFavorite(product.id);
  const discount = discountPercent(
    product.price_cents,
    product.compare_at_price_cents
  );
  const outOfStock = product.stock <= 0;

  return (
    <article className="luxe-card group flex flex-col overflow-hidden rounded-2xl">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-950"
      >
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/60 via-transparent to-transparent opacity-60 transition group-hover:opacity-30" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {discount && (
            <span className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-xs font-bold text-white shadow-lg shadow-orange-500/30">
              -{discount}%
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-zinc-950/90 px-2.5 py-0.5 text-xs font-semibold text-rose-400 border border-rose-500/30">
              Rupture
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={fav ? "Retirer des favoris" : "Ajouter aux favoris"}
          onClick={(e) => {
            e.preventDefault();
            void toggleFavorite(product.id);
          }}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-zinc-950/75 text-zinc-300 backdrop-blur transition hover:scale-110 hover:border-rose-400/50 hover:text-rose-400 active:scale-95 cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${fav ? "fill-rose-500 text-rose-500" : ""}`}
          />
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold uppercase tracking-wider text-amber-400 truncate">
            {product.brand}
          </span>
          <div className="flex items-center gap-2 shrink-0 text-zinc-400">
            {typeof product.views_count === "number" && (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-zinc-500">
                <Eye className="h-3 w-3" />
                {product.views_count}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {Number(product.rating_avg).toFixed(1)}
            </span>
          </div>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-2 text-base font-semibold text-white transition hover:text-orange-400 line-clamp-2"
        >
          {product.name}
        </Link>

        <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2">
          {product.short_description}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            {product.compare_at_price_cents &&
              product.compare_at_price_cents > product.price_cents && (
                <p className="text-xs text-zinc-500 line-through">
                  {formatEur(product.compare_at_price_cents)}
                </p>
              )}
            <p className="text-lg font-bold text-white">
              {formatEur(product.price_cents)}
            </p>
          </div>

          <button
            disabled={outOfStock}
            onClick={() =>
              addItem({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                brand: product.brand,
                priceCents: product.price_cents,
                imageUrl: product.image_url,
                maxStock: product.stock,
              })
            }
            className="luxe-btn-shine inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/20 to-orange-500/20 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:from-amber-500 hover:to-orange-500 hover:text-white active:scale-95 disabled:opacity-40 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Ajouter
          </button>
        </div>
      </div>
    </article>
  );
}
