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
import type { CartItem } from "@/types/shop";
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
} from "@/lib/format";

type AddCartInput = Omit<CartItem, "quantity" | "cartKey">;

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: AddCartInput, quantity?: number) => void;
  updateQuantity: (cartKey: string, quantity: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "volttech_cart_v1";

function buildCartKey(productId: string, variantId?: string | null): string {
  return variantId ? `${productId}:${variantId}` : productId;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCart = async () => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const normalized = parsed.map((i: CartItem) => ({
              ...i,
              cartKey: i.cartKey || buildCartKey(i.productId, i.variantId),
            }));
            setItems(normalized);
          }
        }
      } catch {
        // Ignore storage errors
      } finally {
        if (active) setHydrated(true);
      }
    };
    void Promise.resolve().then(loadCart);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((incoming: AddCartInput, quantity = 1) => {
    const cartKey = buildCartKey(incoming.productId, incoming.variantId);
    setItems((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === cartKey
            ? {
                ...i,
                quantity: Math.min(
                  i.quantity + quantity,
                  Math.max(1, i.maxStock)
                ),
              }
            : i
        );
      }
      return [
        ...prev,
        {
          ...incoming,
          cartKey,
          quantity: Math.min(quantity, Math.max(1, incoming.maxStock)),
        },
      ];
    });
    setIsOpen(true);
  }, []);

  const updateQuantity = useCallback((cartKey: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.cartKey !== cartKey);
      }
      return prev.map((i) =>
        i.cartKey === cartKey
          ? { ...i, quantity: Math.min(quantity, Math.max(1, i.maxStock)) }
          : i
      );
    });
  }, []);

  const removeItem = useCallback((cartKey: string) => {
    setItems((prev) => prev.filter((i) => i.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
    [items]
  );

  const shippingCents = useMemo(() => {
    if (subtotalCents === 0) return 0;
    return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : STANDARD_SHIPPING_CENTS;
  }, [subtotalCents]);

  const totalCents = subtotalCents + shippingCents;

  const value = useMemo(
    () => ({
      items,
      isOpen,
      itemCount,
      subtotalCents,
      shippingCents,
      totalCents,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      isOpen,
      itemCount,
      subtotalCents,
      shippingCents,
      totalCents,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
