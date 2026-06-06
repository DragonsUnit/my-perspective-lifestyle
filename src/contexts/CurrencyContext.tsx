import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const SUPPORTED_CURRENCIES = [
  { code: "USD", symbol: "$",  label: "US Dollar" },
  { code: "EUR", symbol: "€",  label: "Euro" },
  { code: "GBP", symbol: "£",  label: "Pound" },
  { code: "JPY", symbol: "¥",  label: "Yen" },
  { code: "CNY", symbol: "¥",  label: "Yuan" },
  { code: "INR", symbol: "₹",  label: "Rupee" },
  { code: "AUD", symbol: "A$", label: "AU Dollar" },
  { code: "CAD", symbol: "C$", label: "CA Dollar" },
  { code: "BRL", symbol: "R$", label: "Real" },
  { code: "AED", symbol: "د.إ",label: "Dirham" },
  { code: "LKR", symbol: "Rs", label: "Sri Lanka Rs" },
] as const;

type Rates = Record<string, number>; // base USD

interface CurrencyCtx {
  currency: string;
  setCurrency: (c: string) => void;
  rates: Rates;
  convert: (amount: number, from?: string) => number;
  format: (amount: number, from?: string) => string;
}

const Ctx = createContext<CurrencyCtx | null>(null);

const FALLBACK_RATES: Rates = {
  USD: 1, EUR: 0.92, GBP: 0.79, JPY: 156, CNY: 7.25, INR: 83.3,
  AUD: 1.52, CAD: 1.37, BRL: 5.4, AED: 3.67, LKR: 305,
};

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currency, setCurrencyState] = useState<string>(
    () => localStorage.getItem("aero_currency") || "USD"
  );
  const [rates, setRates] = useState<Rates>(FALLBACK_RATES);

  // Load user's preferred currency from profile
  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("preferred_currency")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.preferred_currency) {
          setCurrencyState(data.preferred_currency);
          localStorage.setItem("aero_currency", data.preferred_currency);
        }
      });
  }, [user]);

  // Fetch live FX rates (cached 1h)
  useEffect(() => {
    const cached = localStorage.getItem("aero_fx");
    if (cached) {
      try {
        const { rates: r, ts } = JSON.parse(cached);
        if (Date.now() - ts < 3600_000 && r) {
          setRates({ ...FALLBACK_RATES, ...r });
          return;
        }
      } catch { /* ignore */ }
    }
    supabase.functions.invoke("fx-rates").then(({ data }) => {
      if (data?.rates) {
        setRates({ ...FALLBACK_RATES, ...data.rates });
        localStorage.setItem("aero_fx", JSON.stringify({ rates: data.rates, ts: Date.now() }));
      }
    }).catch(() => { /* keep fallback */ });
  }, []);

  const setCurrency = useCallback((c: string) => {
    setCurrencyState(c);
    localStorage.setItem("aero_currency", c);
    if (user) {
      supabase.from("profiles").update({ preferred_currency: c }).eq("user_id", user.id);
    }
  }, [user]);

  const convert = useCallback((amount: number, from = "USD") => {
    if (!amount) return 0;
    const fromRate = rates[from] ?? 1;
    const toRate = rates[currency] ?? 1;
    return (amount / fromRate) * toRate;
  }, [rates, currency]);

  const format = useCallback((amount: number, from = "USD") => {
    const value = convert(amount, from);
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: value >= 100 ? 0 : 2,
      }).format(value);
    } catch {
      return `${currency} ${value.toFixed(2)}`;
    }
  }, [convert, currency]);

  return (
    <Ctx.Provider value={{ currency, setCurrency, rates, convert, format }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCurrency must be used inside CurrencyProvider");
  return ctx;
}
