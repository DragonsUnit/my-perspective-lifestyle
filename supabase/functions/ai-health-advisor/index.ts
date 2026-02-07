import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { destination, tripDuration, travelerProfile, currentLocation } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (!destination) {
      return new Response(JSON.stringify({ error: "destination is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are an expert travel health advisor for international travelers. Provide detailed, country-specific health guidance.

Return a JSON object with this structure:
{
  "destination": "string",
  "riskLevel": "low" | "medium" | "high",
  "vaccinations": [
    { "name": "string", "required": boolean, "recommended": boolean, "notes": "string" }
  ],
  "healthAlerts": [
    { "type": "disease" | "air_quality" | "food_safety" | "water" | "insect", "severity": "low" | "medium" | "high", "title": "string", "description": "string", "precautions": ["string"] }
  ],
  "nearbyMedical": [
    { "type": "hospital" | "clinic" | "pharmacy", "name": "string", "distance": "string", "address": "string", "emergencyNumber": "string", "open24h": boolean }
  ],
  "emergencyInfo": {
    "localEmergencyNumber": "string",
    "ambulanceNumber": "string",
    "policeNumber": "string",
    "nearestEmbassy": "string"
  },
  "generalTips": ["string"],
  "waterSafety": "safe" | "boil" | "bottled_only",
  "sunExposureRisk": "low" | "moderate" | "high" | "extreme"
}`;

    const userPrompt = `Provide comprehensive travel health advice for a trip to ${destination}.
Trip duration: ${tripDuration || "7 days"}
Traveler profile: ${travelerProfile || "General adult traveler"}
${currentLocation ? `Current location: ${currentLocation}` : ""}

Include vaccination recommendations, current health alerts, nearby medical facilities, and emergency information.`;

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
      return new Response(JSON.stringify({ error: "Health advisor failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("No content in AI response");

    const healthAdvice = JSON.parse(content);

    return new Response(JSON.stringify({ healthAdvice }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("health advisor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
