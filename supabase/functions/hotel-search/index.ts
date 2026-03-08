import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, searchQuery, mood, checkIn, checkOut, guests, hotelType, minPrice, maxPrice, city, hotelId } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // ACTION: Search hotels with availability
    if (action === "search") {
      let query = supabase
        .from("hotels")
        .select(`
          *,
          hotel_rooms (
            id, name, room_type, base_price_per_night, max_guests, max_adults,
            max_children, bed_type, bed_count, room_size_sqm, images, amenities,
            view_type, total_units, status, currency
          )
        `)
        .eq("status", "active")
        .order("is_featured", { ascending: false })
        .order("average_rating", { ascending: false });

      if (city) query = query.ilike("city", `%${city}%`);
      if (hotelType && hotelType !== "all") query = query.eq("hotel_type", hotelType);
      if (minPrice) query = query.gte("min_price_per_night", minPrice);
      if (maxPrice) query = query.lte("min_price_per_night", maxPrice);
      if (mood && mood !== "all") query = query.contains("mood_tags", [mood]);
      if (searchQuery) {
        query = query.or(`name.ilike.%${searchQuery}%,city.ilike.%${searchQuery}%,country.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
      }

      const { data: hotels, error } = await query.limit(50);
      if (error) throw error;

      // If dates provided, check availability
      let results = hotels || [];
      if (checkIn && checkOut && results.length > 0) {
        const hotelIds = results.map(h => h.id);
        const { data: availability } = await supabase
          .from("hotel_room_availability")
          .select("*")
          .in("hotel_id", hotelIds)
          .gte("date", checkIn)
          .lt("date", checkOut)
          .eq("is_blocked", false);

        // Annotate rooms with availability info
        results = results.map(hotel => ({
          ...hotel,
          hotel_rooms: (hotel.hotel_rooms || []).map((room: any) => {
            const roomAvail = (availability || []).filter((a: any) => a.room_id === room.id);
            const hasCustomPricing = roomAvail.length > 0;
            const avgPrice = hasCustomPricing
              ? roomAvail.reduce((sum: number, a: any) => sum + (a.custom_price || room.base_price_per_night), 0) / roomAvail.length
              : room.base_price_per_night;
            const isAvailable = roomAvail.every((a: any) => a.available_units > a.booked_units);
            return { ...room, computed_price: avgPrice, is_available: roomAvail.length === 0 ? true : isAvailable };
          }),
        }));
      }

      // Filter by guest count
      if (guests) {
        results = results.filter(h =>
          (h.hotel_rooms || []).some((r: any) => r.max_guests >= guests)
        );
      }

      return new Response(JSON.stringify({ hotels: results, total: results.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ACTION: Get hotel detail with rooms & reviews
    if (action === "detail") {
      if (!hotelId) throw new Error("hotelId required");

      const [hotelRes, roomsRes, reviewsRes] = await Promise.all([
        supabase.from("hotels").select("*").eq("id", hotelId).single(),
        supabase.from("hotel_rooms").select("*").eq("hotel_id", hotelId).eq("status", "active").order("sort_order"),
        supabase.from("hotel_reviews").select("*").eq("hotel_id", hotelId).order("created_at", { ascending: false }).limit(20),
      ]);

      if (hotelRes.error) throw hotelRes.error;

      // Check availability if dates provided
      let rooms = roomsRes.data || [];
      if (checkIn && checkOut) {
        const { data: availability } = await supabase
          .from("hotel_room_availability")
          .select("*")
          .eq("hotel_id", hotelId)
          .gte("date", checkIn)
          .lt("date", checkOut);

        rooms = rooms.map((room: any) => {
          const roomAvail = (availability || []).filter((a: any) => a.room_id === room.id);
          const blockedDates = roomAvail.filter((a: any) => a.is_blocked);
          const fullyBooked = roomAvail.filter((a: any) => a.booked_units >= a.available_units);
          const isAvailable = blockedDates.length === 0 && fullyBooked.length === 0;
          const avgPrice = roomAvail.length > 0
            ? roomAvail.reduce((sum: number, a: any) => sum + (a.custom_price || room.base_price_per_night), 0) / roomAvail.length
            : room.base_price_per_night;
          return { ...room, is_available: isAvailable, computed_price: avgPrice };
        });
      }

      // Compute review breakdown
      const reviews = reviewsRes.data || [];
      const reviewBreakdown = {
        cleanliness: 0, comfort: 0, location: 0, facilities: 0, staff: 0, value: 0,
      };
      if (reviews.length > 0) {
        reviews.forEach((r: any) => {
          reviewBreakdown.cleanliness += r.cleanliness_rating || 0;
          reviewBreakdown.comfort += r.comfort_rating || 0;
          reviewBreakdown.location += r.location_rating || 0;
          reviewBreakdown.facilities += r.facilities_rating || 0;
          reviewBreakdown.staff += r.staff_rating || 0;
          reviewBreakdown.value += r.value_rating || 0;
        });
        Object.keys(reviewBreakdown).forEach(k => {
          (reviewBreakdown as any)[k] = ((reviewBreakdown as any)[k] / reviews.length).toFixed(1);
        });
      }

      return new Response(JSON.stringify({
        hotel: hotelRes.data,
        rooms,
        reviews,
        reviewBreakdown,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ACTION: AI mood recommendations
    if (action === "mood_recommend") {
      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

      // First get available hotels
      const { data: hotels } = await supabase
        .from("hotels")
        .select("id, name, short_description, hotel_type, city, country, mood_tags, amenities, average_rating, min_price_per_night, cover_image")
        .eq("status", "active")
        .order("average_rating", { ascending: false })
        .limit(20);

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content: `You are Aero, an AI travel companion. Given a traveler's mood and available hotels, recommend the top 5 best-matching stays with personalized explanations. Return JSON:
{
  "recommendations": [
    {
      "hotel_id": "string",
      "match_score": number (0-100),
      "reason": "string (2 sentences, warm & personal)",
      "mood_match": "string (why this fits their mood)"
    }
  ],
  "mood_insight": "string (1 sentence about their travel vibe)"
}`
            },
            {
              role: "user",
              content: `Traveler mood: ${mood || "relaxed"}, Guests: ${guests || 2}, Budget: ${minPrice || 0}-${maxPrice || 999}/night. Available hotels: ${JSON.stringify(hotels)}`
            }
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Credits needed" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error("AI request failed");
      }

      const aiData = await response.json();
      const content = aiData.choices?.[0]?.message?.content;
      const result = JSON.parse(content);

      return new Response(JSON.stringify({ ...result, hotels }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ACTION: Check availability for specific room + dates
    if (action === "check_availability") {
      const { roomId } = await req.json();
      if (!roomId || !checkIn || !checkOut) throw new Error("roomId, checkIn, checkOut required");

      const { data: availability } = await supabase
        .from("hotel_room_availability")
        .select("*")
        .eq("room_id", roomId)
        .gte("date", checkIn)
        .lt("date", checkOut)
        .order("date");

      const { data: room } = await supabase
        .from("hotel_rooms")
        .select("*")
        .eq("id", roomId)
        .single();

      const blocked = (availability || []).filter(a => a.is_blocked);
      const fullyBooked = (availability || []).filter(a => a.booked_units >= a.available_units);
      const isAvailable = blocked.length === 0 && fullyBooked.length === 0;

      const prices = (availability || []).map(a => a.custom_price || room?.base_price_per_night || 0);
      const totalPrice = prices.length > 0 ? prices.reduce((s, p) => s + p, 0) : (room?.base_price_per_night || 0);

      return new Response(JSON.stringify({
        available: isAvailable,
        room,
        dates: availability,
        totalPrice,
        blockedDates: blocked.map(b => b.date),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("hotel-search error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
