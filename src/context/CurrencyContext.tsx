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
import type { SupportedCurrency } from "@/types/shop";
import { formatFromEurCents } from "@/lib/format";

interface CurrencyContextValue {
  currency: SupportedCurrency;
  setCurrency: (next: SupportedCurrency) => void;
  formatEur: (eurCents: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);
const STORAGE_KEY = "kanakomo_currency_v1";

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<SupportedCurrency>("XOF");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (
          active &&
          (saved === "XOF" || saved === "EUR" || saved === "USD")
        ) {
          setCurrencyState(saved);
        }
      } catch {
        // ignore
      }
    };
    void Promise.resolve().then(load);
    return () => {
      active = false;
    };
  }, []);

  const setCurrency = useCallback((next: SupportedCurrency) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const formatEur = useCallback(
    (eurCents: number) => formatFromEurCents(eurCents, currency),
    [currency]
  );

  const value = useMemo(
    () => ({ currency, setCurrency, formatEur }),
    [currency, setCurrency, formatEur]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used inside CurrencyProvider");
  }
  return ctx;
}
