import { useCurrency } from "@/contexts/CurrencyContext";

interface MoneyProps {
  amount: number;
  from?: string; // source currency, default USD
  className?: string;
}

/** Renders a price converted to the user's preferred currency. */
export function Money({ amount, from = "USD", className }: MoneyProps) {
  const { format } = useCurrency();
  return <span className={className}>{format(amount, from)}</span>;
}
