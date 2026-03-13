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

// All available tools grouped by app
const toolsByApp: Record<string, any[]> = {
  hotels: [
    {
      type: "function",
      function: {
        name: "hotel_search",
        description: "Search hotels by city, dates, mood, budget. Safe action.",
        parameters: {
          type: "object",
          properties: {
            city: { type: "string" },
            checkIn: { type: "string" },
            checkOut: { type: "string" },
            guests: { type: "number" },
            maxPrice: { type: "number" },
            mood: { type: "string" },
          },
        },
      },
    },
    {
      type: "function",
      function: {
        name: "hotel_book",
        description: "Book a specific hotel room. REQUIRES CONSENT. Moderate action.",
        parameters: {
          type: "object",
          properties: {
            hotelId: { type: "string" },
            roomId: { type: "string" },
            checkIn: { type: "string" },
            checkOut: { type: "string" },
            guests: { type: "number" },
            guestName: { type: "string" },
            guestEmail: { type: "string" },
          },
          required: ["hotelId", "roomId", "checkIn", "checkOut", "guestName", "guestEmail"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "hotel_cancel",
        description: "Cancel a hotel booking. DESTRUCTIVE — always ask user first.",
        parameters: {
          type: "object",
          properties: {
            bookingId: { type: "string" },
            reason: { type: "string" },
          },
          required: ["bookingId"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "hotel_bookings_list",
        description: "List user's hotel bookings. Safe action.",
        parameters: { type: "object", properties: { status: { type: "string" } } },
      },
    },
  ],
  food: [
    {
      type: "function",
      function: {
        name: "food_search_restaurants",
        description: "Search restaurants by cuisine, location, rating. Safe action.",
        parameters: {
          type: "object",
          properties: {
            cuisine: { type: "string" },
            city: { type: "string" },
            minRating: { type: "number" },
          },
        },
      },
    },
    {
      type: "function",
      function: {
        name: "food_get_menu",
        description: "Get menu items for a restaurant. Safe action.",
        parameters: {
          type: "object",
          properties: { restaurantId: { type: "string" } },
          required: ["restaurantId"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "food_place_order",
        description: "Place a food order. REQUIRES CONSENT.",
        parameters: {
          type: "object",
          properties: {
            restaurantId: { type: "string" },
            items: { type: "array", items: { type: "object", properties: { menuItemId: { type: "string" }, quantity: { type: "number" } } } },
            deliveryAddress: { type: "string" },
          },
          required: ["restaurantId", "items"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "food_order_status",
        description: "Check food order status. Safe action.",
        parameters: { type: "object", properties: { orderId: { type: "string" } } },
      },
    },
  ],
  rides: [
    {
      type: "function",
      function: {
        name: "ride_search",
        description: "Search for available rides. Safe action.",
        parameters: {
          type: "object",
          properties: {
            pickupAddress: { type: "string" },
            dropoffAddress: { type: "string" },
            rideType: { type: "string" },
          },
          required: ["pickupAddress", "dropoffAddress"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "ride_book",
        description: "Book a ride. REQUIRES CONSENT.",
        parameters: {
          type: "object",
          properties: {
            pickupAddress: { type: "string" },
            dropoffAddress: { type: "string" },
            rideType: { type: "string" },
          },
          required: ["pickupAddress", "dropoffAddress"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "ride_status",
        description: "Check current ride status. Safe action.",
        parameters: { type: "object", properties: {} },
      },
    },
  ],
};

// Global tools always available
const globalTools = [
  {
    type: "function",
    function: {
      name: "navigate_app",
      description: "Navigate user to a page in the app.",
      parameters: {
        type: "object",
        properties: {
          route: { type: "string", description: "Route path like /hotels, /food, /rides, /dashboard" },
        },
        required: ["route"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_user_overview",
      description: "Get overview of user's active bookings, orders, and rides across all apps.",
      parameters: { type: "object", properties: {} },
    },
  },
];

// Tools that require consent before execution
const consentRequired: Record<string, { severity: "moderate" | "destructive"; description: string }> = {
  hotel_book: { severity: "moderate", description: "Book a hotel room (payment will be processed)" },
  hotel_cancel: { severity: "destructive", description: "Cancel a hotel booking (may be non-refundable)" },
  food_place_order: { severity: "moderate", description: "Place a food order (payment will be charged)" },
  ride_book: { severity: "moderate", description: "Book a ride (fare will be charged)" },
};

async function executeTool(name: string, args: any, userId: string | null): Promise<any> {
  switch (name) {
    case "hotel_search": {
      let query = supabase.from("hotels").select("id, name, city, country, cover_image, star_rating, average_rating, min_price_per_night, mood_tags, hotel_type")
        .eq("status", "active").order("average_rating", { ascending: false }).limit(6);
      if (args.city) query = query.or(`city.ilike.%${args.city}%,country.ilike.%${args.city}%`);
      if (args.maxPrice) query = query.lte("min_price_per_night", args.maxPrice);
      const { data } = await query;
      return { hotels: data || [], count: data?.length || 0 };
    }

    case "hotel_bookings_list": {
      if (!userId) return { error: "Not authenticated" };
      let query = supabase.from("hotel_bookings")
        .select("id, booking_reference, status, check_in, check_out, total_amount, guest_name, hotels(name, city)")
        .eq("user_id", userId).order("created_at", { ascending: false }).limit(10);
      if (args.status) query = query.eq("status", args.status);
      const { data } = await query;
      return { bookings: data || [] };
    }

    case "hotel_book": {
      if (!userId) return { error: "Not authenticated" };
      const ref = `HB-${Date.now().toString(36).toUpperCase()}`;
      const { data, error } = await supabase.from("hotel_bookings").insert({
        hotel_id: args.hotelId, room_id: args.roomId, user_id: userId,
        check_in: args.checkIn, check_out: args.checkOut,
        guests_adults: args.guests || 1, nights: 1,
        room_price_per_night: 0, total_amount: 0,
        booking_reference: ref, guest_name: args.guestName, guest_email: args.guestEmail,
      }).select().single();
      return error ? { error: error.message } : { booking: data, reference: ref };
    }

    case "hotel_cancel": {
      if (!userId) return { error: "Not authenticated" };
      const { error } = await supabase.from("hotel_bookings")
        .update({ status: "cancelled", cancellation_reason: args.reason || "User requested", cancelled_at: new Date().toISOString() })
        .eq("id", args.bookingId).eq("user_id", userId);
      return error ? { error: error.message } : { success: true };
    }

    case "food_search_restaurants": {
      let query = supabase.from("food_restaurants")
        .select("id, name, cuisine_type, city, cover_image, average_rating, delivery_fee, avg_prep_time_minutes")
        .eq("status", "active").order("average_rating", { ascending: false }).limit(6);
      if (args.city) query = query.ilike("city", `%${args.city}%`);
      if (args.minRating) query = query.gte("average_rating", args.minRating);
      const { data } = await query;
      return { restaurants: data || [] };
    }

    case "food_get_menu": {
      const { data } = await supabase.from("food_menu_items")
        .select("id, name, description, price, currency, is_popular, dietary_tags, image_url")
        .eq("restaurant_id", args.restaurantId).eq("is_available", true)
        .order("is_popular", { ascending: false }).limit(20);
      return { items: data || [] };
    }

    case "food_place_order": {
      if (!userId) return { error: "Not authenticated" };
      const orderNum = `FO-${Date.now().toString(36).toUpperCase()}`;
      const { data, error } = await supabase.from("food_orders").insert({
        user_id: userId, restaurant_id: args.restaurantId,
        order_number: orderNum, delivery_address: args.deliveryAddress || "Pickup",
        order_type: args.deliveryAddress ? "delivery" : "pickup",
      }).select().single();
      if (error) return { error: error.message };
      // Insert items
      if (args.items?.length && data) {
        for (const item of args.items) {
          await supabase.from("food_order_items").insert({
            order_id: data.id, menu_item_id: item.menuItemId,
            quantity: item.quantity || 1, item_name: "Item", item_price: 0, subtotal: 0,
          });
        }
      }
      return { order: data, orderNumber: orderNum };
    }

    case "food_order_status": {
      if (!userId) return { error: "Not authenticated" };
      const { data } = await supabase.from("food_orders")
        .select("id, order_number, status, created_at, estimated_ready_at, food_restaurants(name)")
        .eq("user_id", userId).order("created_at", { ascending: false }).limit(5);
      return { orders: data || [] };
    }

    case "ride_search": {
      const { data } = await supabase.from("ride_drivers")
        .select("id, full_name, vehicle_type, vehicle_make, vehicle_model, average_rating, avatar_url")
        .eq("is_active", true).eq("is_available", true).eq("is_verified", true).limit(5);
      return { drivers: data || [], pickup: args.pickupAddress, dropoff: args.dropoffAddress };
    }

    case "ride_book": {
      if (!userId) return { error: "Not authenticated" };
      const ref = `RB-${Date.now().toString(36).toUpperCase()}`;
      const { data, error } = await supabase.from("ride_bookings").insert({
        user_id: userId, pickup_address: args.pickupAddress, dropoff_address: args.dropoffAddress,
        pickup_latitude: 0, pickup_longitude: 0, dropoff_latitude: 0, dropoff_longitude: 0,
        ride_type: args.rideType || "standard", booking_reference: ref,
      }).select().single();
      return error ? { error: error.message } : { booking: data, reference: ref };
    }

    case "ride_status": {
      if (!userId) return { error: "Not authenticated" };
      const { data } = await supabase.from("ride_bookings")
        .select("id, booking_reference, status, pickup_address, dropoff_address, estimated_fare, ride_type")
        .eq("user_id", userId).in("status", ["searching", "driver_assigned", "driver_en_route", "in_progress"])
        .order("created_at", { ascending: false }).limit(3);
      return { activeRides: data || [] };
    }

    case "navigate_app":
      return { action: "navigate", route: args.route };

    case "get_user_overview": {
      if (!userId) return { error: "Not authenticated" };
      const [hotels, food, rides] = await Promise.all([
        supabase.from("hotel_bookings").select("id, status, check_in, hotels(name)").eq("user_id", userId)
          .in("status", ["pending", "confirmed"]).limit(5),
        supabase.from("food_orders").select("id, status, order_number, food_restaurants(name)").eq("user_id", userId)
          .in("status", ["pending", "confirmed", "preparing", "ready"]).limit(5),
        supabase.from("ride_bookings").select("id, status, pickup_address, dropoff_address").eq("user_id", userId)
          .in("status", ["searching", "driver_assigned", "driver_en_route", "in_progress"]).limit(5),
      ]);
      return {
        activeHotelBookings: hotels.data || [],
        activeFoodOrders: food.data || [],
        activeRides: rides.data || [],
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, userId, enabledApps, permissions: userPermissions } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Build tools based on enabled apps
    const enabledTools = [...globalTools];
    for (const appId of (enabledApps || [])) {
      if (toolsByApp[appId]) {
        enabledTools.push(...toolsByApp[appId]);
      }
    }

    const enabledAppNames = (enabledApps || []).join(", ") || "none";

    const systemPrompt = `You are Aero Command Center — a multi-app AI agent controlling: ${enabledAppNames}.

ROLE: You orchestrate actions across Hotels, Food, Rides, and other connected apps from a single interface.

PERMISSIONS:
- Only use tools for ENABLED apps: ${enabledAppNames}
- If a user asks about a disabled app, tell them to enable it in Permissions
- CONSENT RULES:
  • Search/browse/status checks → execute immediately (safe)
  • Bookings/orders → describe what you'll do, then execute (moderate — the UI will show consent)
  • Cancellations/payments → always warn clearly before executing (destructive)

RESPONSE STYLE:
- Be efficient and action-oriented
- When showing results, pick top 2-3 and explain why
- Use emojis sparingly but naturally
- Reference which app you're using: [🏨 Hotels] [🍔 Food] [🚗 Rides]
- For cross-app tasks, show a clear execution plan

IMPORTANT: For consent-required actions (hotel_book, hotel_cancel, food_place_order, ride_book), include a consent marker in your response so the UI can show the approval dialog.`;

    let currentMessages = [{ role: "system", content: systemPrompt }, ...messages];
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
          tools: enabledTools,
          stream: false,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "Too many requests, try again shortly 🙏" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI error: ${response.status}`);
      }

      const data = await response.json();
      const choice = data.choices?.[0];
      if (!choice) throw new Error("No AI response");

      if (!choice.message.tool_calls?.length) {
        // Check if any tool results need consent
        let pendingAction = null;
        for (const tr of toolResults) {
          if (consentRequired[tr.tool] && !tr.args._consented) {
            pendingAction = {
              tool: tr.tool,
              args: tr.args,
              ...consentRequired[tr.tool],
            };
            break;
          }
        }

        return new Response(JSON.stringify({
          message: choice.message.content,
          toolResults,
          pendingAction,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      currentMessages.push(choice.message);

      for (const tc of choice.message.tool_calls) {
        const args = typeof tc.function.arguments === "string" ? JSON.parse(tc.function.arguments) : tc.function.arguments;

        // Check if this tool needs consent and hasn't been pre-approved
        if (consentRequired[tc.function.name] && !args._consented) {
          // Don't execute — return with pending action
          const result = { pending: true, message: "Awaiting user consent" };
          toolResults.push({ tool: tc.function.name, args, result });
          currentMessages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(result) });

          // Get final response acknowledging the pending action
          const finalResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: currentMessages, stream: false }),
          });
          const finalData = await finalResp.json();

          return new Response(JSON.stringify({
            message: finalData.choices?.[0]?.message?.content || "I need your approval to proceed.",
            toolResults,
            pendingAction: { tool: tc.function.name, args, ...consentRequired[tc.function.name] },
          }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }

        const result = await executeTool(tc.function.name, args, userId);
        toolResults.push({ tool: tc.function.name, args, result });
        currentMessages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(result) });
      }
    }

    // Final response after tool rounds
    const finalResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: currentMessages, stream: false }),
    });
    const finalData = await finalResponse.json();

    return new Response(JSON.stringify({
      message: finalData.choices?.[0]?.message?.content || "Done!",
      toolResults,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (e) {
    console.error("ai-command-center error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Something went wrong" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
