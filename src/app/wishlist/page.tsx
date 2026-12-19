"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ArrowRight, Loader2 } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";
import { createClient } from "@/lib/supabase/client";
import { ProductCard } from "@/components/products/ProductCard";
import type { ShopProduct } from "@/types/shop";

export default function WishlistPage() {
  const { productIds } = useWishlist();
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function fetchFavorites() {
      if (productIds.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      const supabase = createClient();
      const { data } = await supabase
        .from("shop_products")
        .select("*")
        .in("id", productIds)
        .eq("is_active", true);
      if (active) {
        setProducts((data ?? []) as ShopProduct[]);
        setLoading(false);
      }
    }
    void fetchFavorites();
    return () => {
      active = false;
    };
  }, [productIds]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
          Ma Sélection
        </p>
        <h1 className="mt-1 flex items-center gap-2.5 text-3xl font-bold text-white">
          <Heart className="h-7 w-7 text-rose-500 fill-rose-500" />
          Mes Favoris ({products.length})
        </h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      ) : products.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-white/10 bg-zinc-900/50 p-16 text-center">
          <Heart className="mx-auto h-10 w-10 text-zinc-600" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            Aucun favori pour le moment
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Cliquez sur le cœur d&apos;un produit pour le sauvegarder ici.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400"
          >
            Explorer le catalogue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
