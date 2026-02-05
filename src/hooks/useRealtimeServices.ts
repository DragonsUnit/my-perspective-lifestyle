import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface Service {
  id: string;
  title: string;
  short_description: string | null;
  description: string | null;
  category: string;
  base_price: number;
  currency: string;
  price_per: string;
  images: unknown;
  average_rating: number | null;
  total_reviews: number;
  location: string | null;
  duration_minutes: number | null;
  max_capacity: number | null;
  status: string;
  business_profiles: {
    business_name: string;
    logo_url: string | null;
  } | null;
}

type ServicePayload = RealtimePostgresChangesPayload<{
  [key: string]: any;
}>;

interface UseRealtimeServicesProps {
  onInsert?: (service: any) => void;
  onUpdate?: (service: any) => void;
  onDelete?: (oldService: any) => void;
}

export function useRealtimeServices({
  onInsert,
  onUpdate,
  onDelete,
}: UseRealtimeServicesProps) {
  useEffect(() => {
    const channel = supabase
      .channel("services-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "business_services",
        },
        (payload: ServicePayload) => {
          if (payload.new && onInsert) {
            onInsert(payload.new);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "business_services",
        },
        (payload: ServicePayload) => {
          if (payload.new && onUpdate) {
            onUpdate(payload.new);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "business_services",
        },
        (payload: ServicePayload) => {
          if (payload.old && onDelete) {
            onDelete(payload.old);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [onInsert, onUpdate, onDelete]);
}
