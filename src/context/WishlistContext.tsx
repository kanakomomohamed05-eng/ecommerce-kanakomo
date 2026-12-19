"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";

interface WishlistContextValue {
  productIds: string[];
  count: number;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (productId: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);
const STORAGE_KEY = "volttech_wishlist_v1";

export function WishlistProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const [productIds, setProductIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    async function load() {
      if (userId) {
        const supabase = createClient();
        const { data } = await supabase
          .from("shop_wishlist")
          .select("product_id")
          .eq("user_id", userId);
        if (active && data) {
          setProductIds(data.map((r) => r.product_id));
        }
      } else {
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw && active) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setProductIds(parsed);
          }
        } catch {
          // ignore
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [userId]);

  const isFavorite = useCallback(
    (productId: string) => productIds.includes(productId),
    [productIds]
  );

  const toggleFavorite = useCallback(
    async (productId: string) => {
      const exists = productIds.includes(productId);
      const next = exists
        ? productIds.filter((id) => id !== productId)
        : [...productIds, productId];

      setProductIds(next);

      if (userId) {
        const supabase = createClient();
        if (exists) {
          await supabase
            .from("shop_wishlist")
            .delete()
            .eq("user_id", userId)
            .eq("product_id", productId);
        } else {
          await supabase
            .from("shop_wishlist")
            .insert({ user_id: userId, product_id: productId });
        }
      } else {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
    },
    [productIds, userId]
  );

  const value = useMemo(
    () => ({
      productIds,
      count: productIds.length,
      isFavorite,
      toggleFavorite,
    }),
    [productIds, isFavorite, toggleFavorite]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }
  return ctx;
}
