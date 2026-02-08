import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useMapboxToken = () => {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchToken = async () => {
      try {
        // Fetch token via the edge function
        const { data, error } = await supabase.functions.invoke("ai-map-assistant", {
          body: { action: "discover", location: "init" },
        });
        if (data?.mapboxToken) {
          setToken(data.mapboxToken);
        }
      } catch (e) {
        console.error("Failed to fetch mapbox token:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchToken();
  }, []);

  return { token, loading };
};

export interface MapDiscovery {
  id: string;
  name: string;
  type: "attraction" | "restaurant" | "hidden_gem" | "photo_spot" | "event" | "business";
  description: string;
  rating: number;
  priceLevel: string;
  distance: string;
  duration: string;
  bestTime: string;
  tags: string[];
  coordinates: { lat: number; lng: number };
  matchScore: number;
}

export interface RouteOption {
  id: string;
  type: "fastest" | "safest" | "scenic" | "eco_friendly";
  label: string;
  description: string;
  duration: string;
  distance: string;
  transportModes: Array<{ mode: string; segment: string; duration: string; cost: string }>;
  safetyScore: number;
  scenicScore: number;
  ecoScore: number;
  estimatedCost: string;
  waypoints: Array<{ name: string; coordinates: { lat: number; lng: number }; note: string }>;
  warnings: string[];
  accessibility: { wheelchairFriendly: boolean; notes: string };
}

export interface SafetyZone {
  name: string;
  safetyScore: number;
  description: string;
  coordinates: { lat: number; lng: number };
  radius: number;
  timeDependent: boolean;
  saferAlternative: string;
}

export interface TourStop {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  narration: string;
  funFact: string;
  photoTip: string;
  duration: string;
  direction: string;
}

export const useMapAssistant = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useCallback(async (action: string, params: Record<string, any>) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("ai-map-assistant", {
        body: { action, ...params },
      });
      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);
      return data?.result;
    } catch (e: any) {
      const msg = e?.message || "Request failed";
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { query, loading, error };
};
