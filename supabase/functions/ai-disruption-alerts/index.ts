import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { destination, travelDates, transportMode, currentBookings } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (!destination) {
      return new Response(JSON.stringify({ error: "destination is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are an AI travel disruption prediction system. Analyze travel plans and provide realistic predictive alerts about potential disruptions including weather, transport delays, strikes, and local events.

Return a JSON object with this structure:
{
  "destination": "string",
  "overallRiskLevel": "low" | "moderate" | "high" | "severe",
  "alerts": [
    {
      "id": "string",
      "type": "weather" | "transport" | "strike" | "event" | "political" | "natural_disaster" | "health",
      "severity": "info" | "warning" | "critical",
      "title": "string",
      "description": "string",
      "probability": number (0-100),
      "expectedTime": "string",
      "duration": "string",
      "affectedServices": ["string"],
      "alternatives": [
        { "option": "string", "details": "string", "estimatedCost": "string", "timeSaved": "string" }
      ]
    }
  ],
  "weatherForecast": {
    "summary": "string",
    "temperature": "string",
    "conditions": "string",
    "advisories": ["string"]
  },
  "transportStatus": [
    { "mode": "string", "status": "normal" | "delays" | "disrupted" | "cancelled", "details": "string" }
  ],
  "smartRerouting": [
    { "originalRoute": "string", "suggestedRoute": "string", "reason": "string", "timeDifference": "string", "costDifference": "string" }
  ],
  "proactiveTips": ["string"]
}`;

    const userPrompt = `Analyze potential travel disruptions for:
Destination: ${destination}
Travel dates: ${JSON.stringify(travelDates || "upcoming week")}
Transport mode: ${transportMode || "mixed"}
Current bookings: ${JSON.stringify(currentBookings || [])}

Provide predictive alerts, alternative routes, and proactive tips.`;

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
      return new Response(JSON.stringify({ error: "Disruption analysis failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("No content in AI response");

    const disruptions = JSON.parse(content);

    return new Response(JSON.stringify({ disruptions }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("disruption alerts error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
