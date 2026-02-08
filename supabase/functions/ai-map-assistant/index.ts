import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, location, interests, budget, timeOfDay, weather, transportPrefs, destination } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const MAPBOX_TOKEN = Deno.env.get("MAPBOX_ACCESS_TOKEN");

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "discover") {
      systemPrompt = `You are an AI travel discovery assistant. Given a location, recommend nearby points of interest. Return JSON:
{
  "discoveries": [
    {
      "id": "string",
      "name": "string",
      "type": "attraction" | "restaurant" | "hidden_gem" | "photo_spot" | "event" | "business",
      "description": "string (2 sentences max)",
      "rating": number (1-5),
      "priceLevel": "$" | "$$" | "$$$" | "$$$$",
      "distance": "string (e.g. 0.5 km)",
      "duration": "string (e.g. 1-2 hours)",
      "bestTime": "string",
      "tags": ["string"],
      "coordinates": { "lat": number, "lng": number },
      "matchScore": number (0-100, how well it matches user interests)
    }
  ],
  "localTip": "string (one insider tip about the area)"
}`;
      userPrompt = `Find interesting places near ${location || "Paris, France"}.
User interests: ${(interests || []).join(", ") || "general sightseeing"}
Budget: ${budget || "moderate"}
Time of day: ${timeOfDay || "afternoon"}
Weather: ${weather || "clear"}
Return 6-8 diverse recommendations sorted by match score.`;
    } else if (action === "route") {
      systemPrompt = `You are an AI route planner. Given origin and destination, suggest optimized routes for different preferences. Return JSON:
{
  "routes": [
    {
      "id": "string",
      "type": "fastest" | "safest" | "scenic" | "eco_friendly",
      "label": "string",
      "description": "string",
      "duration": "string",
      "distance": "string",
      "transportModes": [{"mode": "string", "segment": "string", "duration": "string", "cost": "string"}],
      "safetyScore": number (1-10),
      "scenicScore": number (1-10),
      "ecoScore": number (1-10),
      "estimatedCost": "string",
      "waypoints": [{"name": "string", "coordinates": {"lat": number, "lng": number}, "note": "string"}],
      "warnings": ["string"],
      "accessibility": { "wheelchairFriendly": boolean, "notes": "string" }
    }
  ],
  "currentConditions": "string"
}`;
      userPrompt = `Plan routes from ${location || "current location"} to ${destination || "Eiffel Tower, Paris"}.
Transport preferences: ${(transportPrefs || []).join(", ") || "walking, public transport"}
Time: ${timeOfDay || "afternoon"}
Provide 3-4 route options (fastest, safest, scenic, eco-friendly).`;
    } else if (action === "safety") {
      systemPrompt = `You are an AI safety advisor for travelers. Analyze a location for safety. Return JSON:
{
  "overallSafety": number (1-10),
  "safetyLevel": "very_safe" | "safe" | "moderate" | "caution" | "avoid",
  "zones": [
    {
      "name": "string",
      "safetyScore": number (1-10),
      "description": "string",
      "coordinates": {"lat": number, "lng": number},
      "radius": number,
      "timeDependent": boolean,
      "saferAlternative": "string"
    }
  ],
  "tips": ["string"],
  "emergencyNumbers": {"police": "string", "ambulance": "string", "embassy": "string"},
  "wellLitAreas": ["string"],
  "avoidAfterDark": ["string"]
}`;
      userPrompt = `Analyze safety for travelers in ${location || "Paris, France"}.
Time: ${timeOfDay || "evening"}
Provide zone-by-zone safety ratings and practical tips.`;
    } else if (action === "voice_tour") {
      systemPrompt = `You are an engaging AI tour guide. Create a narrated walking tour. Return JSON:
{
  "tourName": "string",
  "duration": "string",
  "distance": "string",
  "theme": "string",
  "stops": [
    {
      "id": "string",
      "name": "string",
      "coordinates": {"lat": number, "lng": number},
      "narration": "string (3-5 sentences, engaging and informative, as if speaking to the traveler)",
      "funFact": "string",
      "photoTip": "string",
      "duration": "string",
      "direction": "string (brief walking direction to next stop)"
    }
  ],
  "introduction": "string (warm welcome narration, 2-3 sentences)",
  "conclusion": "string (goodbye narration, 1-2 sentences)"
}`;
      userPrompt = `Create a walking tour of ${location || "Montmartre, Paris"}.
Interests: ${(interests || []).join(", ") || "history, art, architecture"}
Duration preference: ${budget || "1-2 hours"}
Include 5-7 stops with engaging narration.`;
    } else {
      return new Response(JSON.stringify({ error: "Invalid action. Use: discover, route, safety, voice_tour" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI request failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("No content in AI response");

    const result = JSON.parse(content);

    // If mapbox token is available, include it for client use
    const responsePayload: any = { result };
    if (MAPBOX_TOKEN) {
      responsePayload.mapboxToken = MAPBOX_TOKEN;
    }

    return new Response(JSON.stringify(responsePayload), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("map assistant error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
