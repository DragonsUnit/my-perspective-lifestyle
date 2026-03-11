import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { origin, destination, date, passengers, budget, cabinClass, sortBy } = await req.json();
    if (!origin || !destination) throw new Error("origin and destination required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an advanced flight search engine. Generate highly realistic flight options between cities.
Rules:
- Use real airline names and realistic IATA codes
- Prices must reflect real-world pricing for the route and class
- Include realistic flight durations, layover times, and aircraft types
- Generate 6-10 diverse options: direct, 1-stop, 2-stop; budget, mid-range, premium
- Include on-time percentages (70-98%), CO2 emissions, Wi-Fi/meal availability
- Aircraft types should be realistic (A320, B777, A350, B787, etc.)
- Layover times should be realistic (45min to 6hrs)
- Sort recommendations based on user preference
- Tag flights: "Best Value", "Fastest", "Cheapest", "Most Comfortable", "Eco-Friendly", "Red-Eye"`,
          },
          {
            role: "user",
            content: `Search flights from "${origin}" to "${destination}".
Date: ${date || "flexible"}
Passengers: ${passengers || 1}
Cabin preference: ${cabinClass || "any"}
Budget: ${budget || "any"}
Sort preference: ${sortBy || "best_value"}

Provide comprehensive results with trade-off analysis.`,
          },
        ],
        tools: [{
          type: "function",
          function: {
            name: "flight_results",
            description: "Return comprehensive flight search results",
            parameters: {
              type: "object",
              properties: {
                summary: { type: "string", description: "2-3 sentence summary of route options and recommendations" },
                origin_airport: {
                  type: "object",
                  properties: { code: { type: "string" }, name: { type: "string" }, city: { type: "string" }, lat: { type: "number" }, lng: { type: "number" } },
                  required: ["code", "name", "city", "lat", "lng"],
                },
                destination_airport: {
                  type: "object",
                  properties: { code: { type: "string" }, name: { type: "string" }, city: { type: "string" }, lat: { type: "number" }, lng: { type: "number" } },
                  required: ["code", "name", "city", "lat", "lng"],
                },
                flights: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      airline: { type: "string" },
                      airline_logo: { type: "string", description: "2-letter IATA airline code" },
                      flight_number: { type: "string" },
                      departure_time: { type: "string", description: "HH:MM format" },
                      arrival_time: { type: "string", description: "HH:MM format, add +1 if next day" },
                      duration: { type: "string", description: "e.g. 14h 30m" },
                      stops: { type: "number" },
                      stop_cities: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            city: { type: "string" },
                            code: { type: "string" },
                            lat: { type: "number" },
                            lng: { type: "number" },
                            layover: { type: "string", description: "e.g. 2h 15m" },
                          },
                          required: ["city", "code", "lat", "lng"],
                        },
                      },
                      price: { type: "number" },
                      currency: { type: "string" },
                      cabin_class: { type: "string" },
                      baggage: { type: "string", description: "e.g. 1x23kg checked + 7kg carry-on" },
                      tags: { type: "array", items: { type: "string" } },
                      co2_kg: { type: "number" },
                      aircraft_type: { type: "string", description: "e.g. Boeing 787-9" },
                      wifi: { type: "boolean" },
                      meal: { type: "boolean" },
                      legroom: { type: "string", description: "e.g. 31 inches" },
                      on_time_percentage: { type: "number", description: "0-100" },
                    },
                    required: ["id", "airline", "flight_number", "departure_time", "arrival_time", "duration", "stops", "price", "currency", "cabin_class"],
                  },
                },
                trade_off_summary: { type: "string", description: "Detailed analysis comparing cheapest vs fastest vs most comfortable options" },
                best_value: { type: "string", description: "ID of best value flight" },
                fastest: { type: "string", description: "ID of fastest flight" },
                cheapest: { type: "string", description: "ID of cheapest flight" },
                price_trend: { type: "string", description: "Brief note on price trends for this route, e.g. 'Prices typically drop 2-3 weeks before departure'" },
              },
              required: ["summary", "origin_airport", "destination_airport", "flights", "trade_off_summary"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "flight_results" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : { summary: "No results", flights: [] };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: unknown) {
    console.error("flight-search error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
