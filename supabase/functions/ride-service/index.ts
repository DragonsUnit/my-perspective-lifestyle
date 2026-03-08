import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, ...params } = await req.json();
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // ACTION: Find nearby available drivers with mood matching
    if (action === "find_drivers") {
      const { pickupLat, pickupLng, mood, energyLevel, rideType, musicPref } = params;

      const { data: drivers } = await supabase
        .from("ride_drivers")
        .select("*")
        .eq("is_active", true)
        .eq("is_available", true)
        .eq("is_verified", true);

      if (!drivers?.length) {
        return json({ drivers: [], message: "No drivers available right now" });
      }

      // Calculate distance and score each driver
      const scored = drivers.map((d: any) => {
        const dist = haversine(pickupLat, pickupLng, d.current_latitude, d.current_longitude);
        let score = 100 - Math.min(dist * 10, 50); // Distance score (closer = better)

        // Mood matching
        if (mood === "tired" || mood === "stressed" || energyLevel < 4) {
          if (d.driving_style === "calm") score += 20;
          if (d.music_preference?.includes("ambient") || d.music_preference?.includes("silence")) score += 10;
        }
        if (mood === "energetic" || mood === "happy") {
          if (d.driving_style === "sporty" || d.driving_style === "balanced") score += 10;
        }
        if (musicPref && d.music_preference?.includes(musicPref)) score += 15;
        if (rideType === "quiet" && d.driving_style === "calm") score += 20;
        if (rideType === "scenic" && d.bio?.toLowerCase().includes("scenic")) score += 15;
        if (rideType === "premium" && d.vehicle_type === "luxury") score += 25;

        return { ...d, distance_km: Math.round(dist * 10) / 10, mood_score: Math.round(score), eta_minutes: Math.max(3, Math.round(dist * 3)) };
      })
        .sort((a: any, b: any) => b.mood_score - a.mood_score)
        .slice(0, 5);

      return json({ drivers: scored });
    }

    // ACTION: Book a ride
    if (action === "book_ride") {
      const { userId, driverId, pickup, dropoff, rideType, routePreference, mood, energy, musicPref, conversationPref, specialRequests, scheduledFor } = params;

      // Estimate fare based on distance
      const dist = haversine(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
      const baseFare = 3;
      const perKm = rideType === "premium" ? 3.5 : rideType === "comfort" ? 2.5 : rideType === "scenic" ? 2.8 : 2.0;
      const estimatedFare = Math.round((baseFare + dist * perKm) * 100) / 100;
      const estimatedDuration = Math.max(5, Math.round(dist * 2.5));

      const { data: booking, error } = await supabase
        .from("ride_bookings")
        .insert({
          user_id: userId,
          driver_id: driverId,
          status: driverId ? "driver_assigned" : "searching",
          ride_type: rideType || "standard",
          pickup_address: pickup.address,
          pickup_latitude: pickup.lat,
          pickup_longitude: pickup.lng,
          pickup_name: pickup.name,
          dropoff_address: dropoff.address,
          dropoff_latitude: dropoff.lat,
          dropoff_longitude: dropoff.lng,
          dropoff_name: dropoff.name,
          route_preference: routePreference || "balanced",
          mood_at_booking: mood,
          energy_at_booking: energy,
          music_preference: musicPref,
          conversation_preference: conversationPref || "friendly",
          special_requests: specialRequests,
          estimated_fare: estimatedFare,
          estimated_distance_km: Math.round(dist * 10) / 10,
          estimated_duration_minutes: estimatedDuration,
          is_scheduled: !!scheduledFor,
          scheduled_for: scheduledFor || null,
          driver_accepted_at: driverId ? new Date().toISOString() : null,
        })
        .select()
        .single();

      if (error) throw error;

      // Mark driver as unavailable
      if (driverId) {
        await supabase.from("ride_drivers").update({ is_available: false }).eq("id", driverId);
      }

      // Get driver info
      let driver = null;
      if (driverId) {
        const { data } = await supabase.from("ride_drivers").select("*").eq("id", driverId).single();
        driver = data;
      }

      return json({ booking, driver, estimatedFare, estimatedDuration });
    }

    // ACTION: Update ride status
    if (action === "update_status") {
      const { rideId, status, actualFare } = params;
      const updates: any = { status };

      if (status === "driver_en_route") updates.driver_accepted_at = new Date().toISOString();
      if (status === "arrived") updates.driver_arrived_at = new Date().toISOString();
      if (status === "in_progress") updates.ride_started_at = new Date().toISOString();
      if (status === "completed") {
        updates.ride_completed_at = new Date().toISOString();
        if (actualFare) updates.actual_fare = actualFare;
        // Free up driver
        const { data: ride } = await supabase.from("ride_bookings").select("driver_id").eq("id", rideId).single();
        if (ride?.driver_id) {
          await supabase.from("ride_drivers").update({ is_available: true, total_rides: supabase.rpc ? undefined : undefined }).eq("id", ride.driver_id);
        }
      }
      if (status === "cancelled") {
        updates.cancelled_at = new Date().toISOString();
        const { data: ride } = await supabase.from("ride_bookings").select("driver_id").eq("id", rideId).single();
        if (ride?.driver_id) {
          await supabase.from("ride_drivers").update({ is_available: true }).eq("id", ride.driver_id);
        }
      }

      const { data, error } = await supabase.from("ride_bookings").update(updates).eq("id", rideId).select().single();
      if (error) throw error;
      return json({ booking: data });
    }

    // ACTION: Get active ride for user
    if (action === "get_active_ride") {
      const { userId } = params;
      const { data } = await supabase
        .from("ride_bookings")
        .select("*, ride_drivers(*)")
        .eq("user_id", userId)
        .in("status", ["searching", "driver_assigned", "driver_en_route", "arrived", "in_progress"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      return json({ ride: data });
    }

    // ACTION: Get ride history
    if (action === "get_history") {
      const { userId, limit: lim } = params;
      const { data } = await supabase
        .from("ride_bookings")
        .select("*, ride_drivers(full_name, avatar_url, vehicle_make, vehicle_model, vehicle_color, average_rating)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(lim || 20);
      return json({ rides: data || [] });
    }

    // ACTION: Rate ride
    if (action === "rate_ride") {
      const { rideId, rating, feedback } = params;
      const { data, error } = await supabase
        .from("ride_bookings")
        .update({ user_rating: rating, user_feedback: feedback })
        .eq("id", rideId)
        .select("driver_id")
        .single();
      if (error) throw error;

      // Update driver average rating
      if (data?.driver_id) {
        const { data: rides } = await supabase
          .from("ride_bookings")
          .select("user_rating")
          .eq("driver_id", data.driver_id)
          .not("user_rating", "is", null);
        if (rides?.length) {
          const avg = rides.reduce((s: number, r: any) => s + r.user_rating, 0) / rides.length;
          await supabase.from("ride_drivers").update({ average_rating: Math.round(avg * 10) / 10 }).eq("id", data.driver_id);
        }
      }
      return json({ success: true });
    }

    // ACTION: AI mood-aware route suggestion
    if (action === "suggest_route") {
      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");
      const MAPBOX_TOKEN = Deno.env.get("MAPBOX_ACCESS_TOKEN");

      const { pickup, dropoff, mood, energy, preference } = params;

      // Get routes from Mapbox
      let routes: any[] = [];
      if (MAPBOX_TOKEN) {
        const profiles = ["driving", "driving-traffic"];
        for (const profile of profiles) {
          try {
            const resp = await fetch(
              `https://api.mapbox.com/directions/v5/mapbox/${profile}/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?geometries=geojson&overview=full&alternatives=true&access_token=${MAPBOX_TOKEN}`
            );
            const data = await resp.json();
            if (data.routes) {
              routes.push(...data.routes.map((r: any) => ({ ...r, profile })));
            }
          } catch { /* skip */ }
        }
      }

      // AI recommendation
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: `You're Aero, a mood-aware travel companion recommending the best route. Return JSON: { "recommended_route_index": number, "reason": "string (2 sentences, warm)", "comfort_tip": "string (1 sentence advice for the ride)", "music_suggestion": "string (genre/playlist)" }` },
            { role: "user", content: `Mood: ${mood || "neutral"}, Energy: ${energy || 5}/10, Preference: ${preference || "balanced"}. ${routes.length} routes available: ${routes.map((r: any, i: number) => `Route ${i}: ${Math.round(r.duration / 60)} min, ${Math.round(r.distance / 1000)} km via ${r.profile}`).join(". ")}` },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        return json({ routes, recommendation: null });
      }

      const aiData = await response.json();
      const recommendation = JSON.parse(aiData.choices?.[0]?.message?.content || "{}");

      return json({ routes, recommendation });
    }

    return json({ error: "Invalid action" }, 400);
  } catch (e) {
    console.error("ride-service error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
