import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

// Tool definitions for the AI agent
const tools = [
  {
    type: "function",
    function: {
      name: "search_hotels",
      description: "Search for hotels based on location, dates, mood, budget, and guest count. Use when the user wants to find accommodation.",
      parameters: {
        type: "object",
        properties: {
          city: { type: "string", description: "City or location to search" },
          checkIn: { type: "string", description: "Check-in date (YYYY-MM-DD)" },
          checkOut: { type: "string", description: "Check-out date (YYYY-MM-DD)" },
          guests: { type: "number", description: "Number of guests" },
          mood: { type: "string", description: "Travel mood: calm, adventure, romantic, luxury, budget, family" },
          hotelType: { type: "string", description: "Type: hotel, eco_lodge, boutique, resort, villa, cabin" },
          minPrice: { type: "number", description: "Minimum price per night" },
          maxPrice: { type: "number", description: "Maximum price per night" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_hotel_detail",
      description: "Get detailed info about a specific hotel including rooms, reviews, and pricing. Use when the user wants to see a specific property.",
      parameters: {
        type: "object",
        properties: {
          hotelId: { type: "string", description: "The hotel ID" },
          checkIn: { type: "string", description: "Check-in date (YYYY-MM-DD)" },
          checkOut: { type: "string", description: "Check-out date (YYYY-MM-DD)" },
        },
        required: ["hotelId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_services",
      description: "Search for travel experiences and services like tours, activities, restaurants. Use when the user asks about things to do or experiences.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query" },
          category: { type: "string", description: "Category: tours, activities, dining, wellness, transport" },
          location: { type: "string", description: "Location to search" },
          maxPrice: { type: "number", description: "Maximum price" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_user_bookings",
      description: "Get the user's current and past bookings. Use to check existing reservations or suggest modifications.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "Filter by status: pending, confirmed, completed, cancelled" },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_user_preferences",
      description: "Retrieve the user's travel preferences, past trip data, and favorite destinations. Use for personalized recommendations.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "add_to_wishlist",
      description: "Add a hotel or service to the user's wishlist/saved items.",
      parameters: {
        type: "object",
        properties: {
          itemId: { type: "string", description: "Hotel or service ID" },
          itemType: { type: "string", enum: ["hotel", "service"], description: "Type of item" },
        },
        required: ["itemId", "itemType"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "navigate_app",
      description: "Navigate the user to a specific page in the app. Use to show maps, hotel details, booking pages, etc.",
      parameters: {
        type: "object",
        properties: {
          route: { type: "string", description: "The route path like /hotels, /hotels/:id, /dashboard/map, /flights, /food" },
          params: { type: "object", description: "Optional parameters like filters to apply" },
        },
        required: ["route"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_weather",
      description: "Get weather forecast for a destination. Use when users ask about weather or when suggesting packing.",
      parameters: {
        type: "object",
        properties: {
          city: { type: "string", description: "City name" },
        },
        required: ["city"],
      },
    },
  },
];

// Execute tool calls
async function executeTool(name: string, args: any, userId: string | null): Promise<any> {
  switch (name) {
    case "search_hotels": {
      const { data: hotels } = await supabase
        .from("hotels")
        .select(`*, hotel_rooms(id, name, room_type, base_price_per_night, max_guests, amenities, images, view_type)`)
        .eq("status", "active")
        .order("is_featured", { ascending: false })
        .order("average_rating", { ascending: false })
        .limit(8);
      
      let results = hotels || [];
      if (args.city) results = results.filter((h: any) => 
        h.city?.toLowerCase().includes(args.city.toLowerCase()) ||
        h.country?.toLowerCase().includes(args.city.toLowerCase()) ||
        h.name?.toLowerCase().includes(args.city.toLowerCase())
      );
      if (args.mood) results = results.filter((h: any) => h.mood_tags?.includes(args.mood));
      if (args.hotelType && args.hotelType !== "all") results = results.filter((h: any) => h.hotel_type === args.hotelType);
      if (args.maxPrice) results = results.filter((h: any) => h.min_price_per_night <= args.maxPrice);
      if (args.guests) results = results.filter((h: any) => 
        h.hotel_rooms?.some((r: any) => r.max_guests >= args.guests)
      );
      
      return { hotels: results.slice(0, 6), total: results.length, searchParams: args };
    }
    
    case "get_hotel_detail": {
      const [hotelRes, roomsRes, reviewsRes] = await Promise.all([
        supabase.from("hotels").select("*").eq("id", args.hotelId).single(),
        supabase.from("hotel_rooms").select("*").eq("hotel_id", args.hotelId).eq("status", "active"),
        supabase.from("hotel_reviews").select("*").eq("hotel_id", args.hotelId).order("created_at", { ascending: false }).limit(5),
      ]);
      return { hotel: hotelRes.data, rooms: roomsRes.data || [], reviews: reviewsRes.data || [] };
    }
    
    case "search_services": {
      let query = supabase.from("business_services").select("*, business_profiles(business_name, city, country, logo_url)")
        .eq("status", "active").order("average_rating", { ascending: false }).limit(6);
      if (args.category) query = query.eq("category", args.category);
      if (args.maxPrice) query = query.lte("base_price", args.maxPrice);
      if (args.query) query = query.or(`title.ilike.%${args.query}%,description.ilike.%${args.query}%`);
      const { data } = await query;
      return { services: data || [], searchParams: args };
    }
    
    case "get_user_bookings": {
      if (!userId) return { bookings: [], message: "User not authenticated" };
      let query = supabase.from("bookings").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(10);
      if (args.status) query = query.eq("status", args.status);
      const { data } = await query;
      // Also get hotel bookings
      const { data: hotelBookings } = await supabase.from("hotel_bookings")
        .select("*, hotels(name, city, country, cover_image)").eq("user_id", userId).order("created_at", { ascending: false }).limit(10);
      return { bookings: data || [], hotelBookings: hotelBookings || [] };
    }
    
    case "get_user_preferences": {
      if (!userId) return { preferences: null };
      const [bookingsRes, moodRes, favRes] = await Promise.all([
        supabase.from("bookings").select("destination_name, total_price, travel_date, status").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
        supabase.from("mood_checkins").select("mood, energy_level, context").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
        supabase.from("hotel_favorites").select("hotel_id, hotels(name, city, hotel_type, mood_tags)").eq("user_id", userId).limit(10),
      ]);
      const pastDestinations = [...new Set((bookingsRes.data || []).map((b: any) => b.destination_name))];
      const avgBudget = (bookingsRes.data || []).filter((b: any) => b.status !== "cancelled")
        .reduce((sum: number, b: any) => sum + (b.total_price || 0), 0) / Math.max((bookingsRes.data || []).length, 1);
      const recentMood = moodRes.data?.[0];
      return {
        pastDestinations, avgBudget: Math.round(avgBudget),
        totalTrips: (bookingsRes.data || []).length,
        recentMood: recentMood?.mood, recentEnergy: recentMood?.energy_level,
        favorites: (favRes.data || []).map((f: any) => f.hotels),
      };
    }
    
    case "add_to_wishlist": {
      if (!userId) return { success: false, message: "Not authenticated" };
      if (args.itemType === "hotel") {
        const { error } = await supabase.from("hotel_favorites").insert({ user_id: userId, hotel_id: args.itemId });
        return { success: !error, message: error ? "Already in wishlist" : "Added to wishlist!" };
      }
      return { success: false, message: "Item type not supported yet" };
    }
    
    case "navigate_app": {
      return { action: "navigate", route: args.route, params: args.params || {} };
    }
    
    case "get_weather": {
      try {
        const apiKey = Deno.env.get("OPENWEATHERMAP_API_KEY");
        if (!apiKey) return { error: "Weather service unavailable" };
        const resp = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(args.city)}&appid=${apiKey}&units=metric`);
        const data = await resp.json();
        return { city: args.city, temp: data.main?.temp, description: data.weather?.[0]?.description, humidity: data.main?.humidity };
      } catch { return { error: "Could not fetch weather" }; }
    }
    
    default:
      return { error: "Unknown tool" };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, userId, conversationId } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Get user context for personalization
    let userContext = "";
    if (userId) {
      const prefs = await executeTool("get_user_preferences", {}, userId);
      if (prefs.pastDestinations?.length) {
        userContext = `\n\nUser context: Has visited ${prefs.pastDestinations.slice(0, 5).join(", ")}. Average budget: $${prefs.avgBudget}/trip. ${prefs.totalTrips} total trips.`;
        if (prefs.recentMood) userContext += ` Current mood: ${prefs.recentMood} (energy: ${prefs.recentEnergy}/10).`;
        if (prefs.favorites?.length) userContext += ` Favorites: ${prefs.favorites.map((f: any) => f?.name).filter(Boolean).join(", ")}.`;
      }
    }

    const systemPrompt = `You are Aero, an emotionally intelligent AI travel companion. You're warm, proactive, and deeply knowledgeable about travel. You don't just answer questions — you actively guide users through their travel journey.

PERSONALITY:
- Friendly and conversational, like a well-traveled friend
- Proactively suggest things based on context (time of day, mood, past preferences)
- Use occasional emojis naturally but don't overdo it
- Be concise but informative — no walls of text
- When presenting options, be opinionated — highlight your top pick and explain why

CAPABILITIES — use tools proactively:
- Search hotels, experiences, flights, food
- Check and manage bookings
- Navigate the app to show users relevant pages
- Remember past trips and preferences
- Add items to wishlist
- Check weather for destinations

RESPONSE FORMAT:
- When showing search results, always describe your top 2-3 picks conversationally
- Include actionable suggestions ("Want me to check availability for those dates?")
- When navigating, explain what you're doing ("Let me pull up that hotel for you...")
- For rich content, use these markers in your response:
  [HOTEL_CARDS] — when you've searched hotels (results will render as cards)
  [BOOKING_SUMMARY] — when showing booking details
  [NAVIGATE:route] — when navigating (e.g., [NAVIGATE:/hotels/abc123])
  [MAP:city] — when suggesting a map view
  [WEATHER:city] — when showing weather info

IMPORTANT: Always try to be helpful in ONE turn. Don't ask unnecessary clarifying questions — make reasonable assumptions and offer to adjust.${userContext}`;

    let currentMessages = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    // Allow up to 3 rounds of tool calls
    let toolResults: any[] = [];
    for (let round = 0; round < 3; round++) {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: currentMessages,
          tools,
          stream: false,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "I'm getting a lot of requests right now. Give me a moment! 🙏" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "AI credits needed" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI error: ${response.status}`);
      }

      const data = await response.json();
      const choice = data.choices?.[0];
      
      if (!choice) throw new Error("No response from AI");

      // If no tool calls, we're done
      if (!choice.message.tool_calls || choice.message.tool_calls.length === 0) {
        return new Response(JSON.stringify({
          message: choice.message.content,
          toolResults,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // Execute tool calls
      currentMessages.push(choice.message);
      
      for (const tc of choice.message.tool_calls) {
        const args = typeof tc.function.arguments === "string" ? JSON.parse(tc.function.arguments) : tc.function.arguments;
        const result = await executeTool(tc.function.name, args, userId);
        toolResults.push({ tool: tc.function.name, args, result });
        currentMessages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(result),
        });
      }
    }

    // If we've exhausted rounds, get a final response
    const finalResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: currentMessages, stream: false }),
    });
    const finalData = await finalResponse.json();
    
    return new Response(JSON.stringify({
      message: finalData.choices?.[0]?.message?.content || "I found some great options! Let me know what catches your eye.",
      toolResults,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (e) {
    console.error("ai-travel-agent error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Something went wrong" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
