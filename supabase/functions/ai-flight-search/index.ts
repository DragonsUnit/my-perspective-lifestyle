import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { origin, destination, date, passengers, budget } = await req.json();
    if (!origin || !destination) throw new Error("origin and destination required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: `You are a flight search engine. Generate realistic flight options between cities. Include real airline names, realistic prices, durations, and layover info. Generate 6-8 diverse options covering direct flights, 1-stop, budget vs premium.` },
          { role: "user", content: `Find flights from ${origin} to ${destination}.\nDate: ${date || "flexible"}\nPassengers: ${passengers || 1}\nBudget: ${budget || "any"}\n\nReturn varied options.` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "flight_results",
            description: "Return flight search results",
            parameters: {
              type: "object",
              properties: {
                summary: { type: "string", description: "Brief summary of route and best options" },
                origin_airport: { type: "object", properties: { code: { type: "string" }, name: { type: "string" }, city: { type: "string" }, lat: { type: "number" }, lng: { type: "number" } }, required: ["code", "name", "city", "lat", "lng"] },
                destination_airport: { type: "object", properties: { code: { type: "string" }, name: { type: "string" }, city: { type: "string" }, lat: { type: "number" }, lng: { type: "number" } }, required: ["code", "name", "city", "lat", "lng"] },
                flights: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      airline: { type: "string" },
                      airline_logo: { type: "string", description: "2-letter IATA code" },
                      flight_number: { type: "string" },
                      departure_time: { type: "string" },
                      arrival_time: { type: "string" },
                      duration: { type: "string" },
                      stops: { type: "number" },
                      stop_cities: { type: "array", items: { type: "object", properties: { city: { type: "string" }, code: { type: "string" }, lat: { type: "number" }, lng: { type: "number" }, layover: { type: "string" } }, required: ["city", "code", "lat", "lng"] } },
                      price: { type: "number" },
                      currency: { type: "string" },
                      cabin_class: { type: "string" },
                      baggage: { type: "string" },
                      tags: { type: "array", items: { type: "string" } },
                      co2_kg: { type: "number" }
                    },
                    required: ["id", "airline", "flight_number", "departure_time", "arrival_time", "duration", "stops", "price", "currency", "cabin_class"]
                  }
                },
                trade_off_summary: { type: "string", description: "Analysis of trade-offs: cheapest vs fastest vs most comfortable" },
                best_value: { type: "string", description: "ID of best value flight" },
                fastest: { type: "string", description: "ID of fastest flight" },
                cheapest: { type: "string", description: "ID of cheapest flight" }
              },
              required: ["summary", "origin_airport", "destination_airport", "flights", "trade_off_summary"]
            }
          }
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
