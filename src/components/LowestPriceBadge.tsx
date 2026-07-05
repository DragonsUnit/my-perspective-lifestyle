import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TrendingDown } from "lucide-react";

interface Props {
  hotelId: string;
  currentPrice: number;
  className?: string;
}

/** Shows a "Lowest in 30 days" badge if the current price is at/below the 30-day minimum. */
export function LowestPriceBadge({ hotelId, currentPrice, className = "" }: Props) {
  const [isLowest, setIsLowest] = useState(false);

  useEffect(() => {
    if (!hotelId || hotelId.startsWith("demo-") || !currentPrice) return;
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    supabase
      .from("hotel_price_history")
      .select("price")
      .eq("hotel_id", hotelId)
      .gte("snapshot_date", since)
      .order("price", { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data && currentPrice <= Number(data.price)) setIsLowest(true);
      });
  }, [hotelId, currentPrice]);

  if (!isLowest) return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-xs font-semibold ${className}`}>
      <TrendingDown className="h-3 w-3" />
      Lowest in 30 days
    </span>
  );
}
