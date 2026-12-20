"use client";

import { useEffect, useState } from "react";
import {
  ShoppingBag,
  Check,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  Minus,
  Plus,
  Heart,
  Eye,
} from "lucide-react";
import type { ShopProduct } from "@/types/shop";
import { discountPercent } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useCurrency } from "@/context/CurrencyContext";

interface ProductDetailClientProps {
  product: ShopProduct;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useWishlist();
  const { formatEur } = useCurrency();
  const fav = isFavorite(product.id);
  const images =
    product.gallery_urls && product.gallery_urls.length > 0
      ? product.gallery_urls
      : [product.image_url];

  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants[0]?.id ?? null
  );
  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? null;

  const activePriceCents = selectedVariant
    ? selectedVariant.price_cents
    : product.price_cents;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;
  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;

  const [selectedImg, setSelectedImg] = useState(images[0]);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    void fetch(`/api/products/${product.id}/view`, { method: "POST" });
  }, [product.id]);

  const discount = discountPercent(
    activePriceCents,
    product.compare_at_price_cents
  );
  const outOfStock = activeStock <= 0;
  const specsEntries = Object.entries(product.specs || {});

  const handleAdd = () => {
    addItem(
      {
        productId: product.id,
        variantId: selectedVariant?.id ?? null,
        variantLabel: selectedVariant?.label ?? null,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        priceCents: activePriceCents,
        imageUrl: product.image_url,
        maxStock: activeStock,
      },
      quantity
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12">
      {/* Gallery */}
      <div className="min-w-0 lg:col-span-6 space-y-4">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 aspect-square">
          <img
            src={selectedImg}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          {discount && (
            <span className="absolute left-4 top-4 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white shadow">
              -{discount}%
            </span>
          )}
        </div>

        {images.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {images.map((url) => (
              <button
                key={url}
                onClick={() => setSelectedImg(url)}
                className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border transition cursor-pointer ${
                  selectedImg === url
                    ? "border-orange-500 ring-2 ring-orange-500/40"
                    : "border-white/10 opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={url}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="min-w-0 lg:col-span-6 flex flex-col">
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-orange-400">
            {product.brand}
          </span>
          <span className="text-xs font-mono text-zinc-500">
            SKU: {activeSku}
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {product.name}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <div className="inline-flex items-center gap-1 text-amber-400">
            <Star className="h-4 w-4 fill-current" />
            <span className="font-semibold text-white">
              {Number(product.rating_avg).toFixed(1)}
            </span>
            <span className="text-zinc-400">
              ({product.rating_count} avis)
            </span>
          </div>
          {typeof product.views_count === "number" && (
            <>
              <span className="text-zinc-600">•</span>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                <Eye className="h-3.5 w-3.5 text-amber-400" />
                {product.views_count.toLocaleString("fr-FR")} vues
              </span>
            </>
          )}
          <span className="text-zinc-600">•</span>
          {outOfStock ? (
            <span className="font-medium text-rose-400">Rupture de stock</span>
          ) : activeStock <= 5 ? (
            <span className="font-medium text-amber-400">
              Plus que {activeStock} en stock
            </span>
          ) : (
            <span className="font-medium text-emerald-400">
              En stock ({activeStock} disponibles)
            </span>
          )}
        </div>

        {/* Price */}
        <div className="mt-6 flex items-baseline gap-3">
          <span className="text-3xl font-extrabold text-white">
            {formatEur(activePriceCents)}
          </span>
          {product.compare_at_price_cents &&
            product.compare_at_price_cents > activePriceCents && (
              <span className="text-lg text-zinc-500 line-through">
                {formatEur(product.compare_at_price_cents)}
              </span>
            )}
          <span className="text-xs text-zinc-500">TTC</span>
        </div>

        {/* Variant Selector */}
        {variants.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Configuration / Variante
            </p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {variants.map((variant) => {
                const isSelected = variant.id === selectedVariant?.id;
                const vOut = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity(1);
                    }}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                      isSelected
                        ? "border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/40"
                        : "border-white/10 bg-zinc-900/60 hover:border-white/25"
                    } ${vOut ? "opacity-55" : ""}`}
                  >
                    <span className="text-sm font-semibold text-white">
                      {variant.label}
                    </span>
                    <div className="mt-1 flex w-full items-center justify-between text-xs">
                      <span className="font-bold text-orange-400">
                        {formatEur(variant.price_cents)}
                      </span>
                      <span
                        className={
                          vOut ? "text-rose-400" : "text-zinc-400"
                        }
                      >
                        {vOut ? "Épuisé" : `${variant.stock} en stock`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <p className="mt-5 text-sm leading-relaxed text-zinc-300">
          {product.description}
        </p>

        {/* Quantity + CTA */}
        <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="inline-flex h-12 items-center rounded-xl border border-white/10 bg-zinc-900">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-3.5 py-3 text-zinc-400 hover:text-white cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-10 text-center text-sm font-semibold text-white">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))
              }
              disabled={outOfStock || quantity >= activeStock}
              className="px-3.5 py-3 text-zinc-400 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className="flex h-12 min-w-[180px] flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
          >
            {added ? (
              <>
                <Check className="h-4 w-4" />
                Ajouté au panier
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                {outOfStock ? "Indisponible" : "Ajouter au panier"}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void toggleFavorite(product.id)}
            aria-label={fav ? "Retirer des favoris" : "Ajouter aux favoris"}
            className={`flex h-12 w-12 items-center justify-center rounded-xl border transition cursor-pointer ${
              fav
                ? "border-rose-500/40 bg-rose-500/15 text-rose-400"
                : "border-white/10 bg-zinc-900 text-zinc-400 hover:text-rose-400"
            }`}
          >
            <Heart className={`h-5 w-5 ${fav ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Guarantees */}
        <div className="mt-8 grid gap-3 rounded-2xl border border-white/10 bg-zinc-900/50 p-4 sm:grid-cols-3 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-orange-400 shrink-0" />
            <span>Livraison 24/48h</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-orange-400 shrink-0" />
            <span>Garantie 2 ans</span>
          </div>
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-orange-400 shrink-0" />
            <span>Retour 30 jours</span>
          </div>
        </div>

        {/* Technical Specs */}
        {specsEntries.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Caractéristiques techniques
            </h2>
            <dl className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/10 bg-zinc-900/40">
              {specsEntries.map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-3 gap-4 px-4 py-3 text-sm"
                >
                  <dt className="text-zinc-400">{label}</dt>
                  <dd className="col-span-2 font-medium text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
