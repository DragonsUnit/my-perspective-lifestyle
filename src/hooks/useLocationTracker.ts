import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

const UPDATE_INTERVAL = 60_000; // 1 minute

export const useLocationTracker = (enabled = true) => {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!enabled || !navigator.geolocation) return;

    const updateLocation = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          await supabase.from("user_locations").upsert(
            {
              user_id: session.user.id,
              latitude,
              longitude,
              accuracy,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );
        },
        () => {}, // silently fail
        { enableHighAccuracy: false, timeout: 10000 }
      );
    };

    updateLocation();
    intervalRef.current = setInterval(updateLocation, UPDATE_INTERVAL);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled]);
};
