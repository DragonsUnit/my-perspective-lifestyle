import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, location, mood, energyLevel, landmark, interests } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "scan_surroundings") {
      systemPrompt = `You are an AR travel guide AI. Given a location and traveler mood/energy, generate AR overlay markers for hidden gems, points of interest, and navigation waypoints. Return JSON:
{
  "markers": [
    {
      "id": "string",
      "name": "string",
      "type": "hidden_gem" | "cultural" | "nature" | "viewpoint" | "cafe" | "wildlife" | "historical",
      "description": "string (1-2 sentences)",
      "narration": "string (3-4 sentences, engaging story for voice narration)",
      "authenticityScore": number (0-100),
      "moodTags": ["calm" | "adventurous" | "romantic" | "energetic" | "reflective"],
      "moodCompatibility": number (0-100),
      "distance": "string (e.g. 120m)",
      "bearing": number (0-360 degrees from north),
      "elevation": number (-10 to 10, relative vertical offset),
      "arScale": number (0.5-2.0, size of AR marker),
      "icon": "string (emoji)",
      "color": "string (hex)"
    }
  ],
  "navigationPath": {
    "waypoints": [
      { "bearing": number, "distance": "string", "instruction": "string", "icon": "string" }
    ],
    "totalDistance": "string",
    "estimatedTime": "string",
    "adaptedForMood": "string (explanation of how route adapts to mood)"
  },
  "ambientInfo": {
    "areaName": "string",
    "atmosphere": "string",
    "bestTimeToVisit": "string",
    "crowdLevel": "low" | "moderate" | "busy"
  }
}`;
      userPrompt = `Scan surroundings at ${location || "Paris, France"}.
Traveler mood: ${mood || "curious"}
Energy level: ${energyLevel || 7}/10
Interests: ${(interests || []).join(", ") || "hidden gems, culture, nature"}
Generate 5-8 AR markers with varied types, plus a navigation path to the top recommendation.`;
    } else if (action === "historical_layer") {
      systemPrompt = `You are an AR historical reconstruction guide. Given a landmark, generate time-layer data showing how it appeared in different eras. Return JSON:
{
  "landmark": "string",
  "currentEra": "string",
  "timeLayers": [
    {
      "id": "string",
      "era": "string (e.g. 'Medieval 1200s', 'Renaissance 1500s')",
      "year": number,
      "title": "string",
      "description": "string (2-3 sentences about this era)",
      "narration": "string (4-6 sentences, engaging historical narration adapted to energy level)",
      "visualChanges": "string (describe how the landmark looked different)",
      "keyFigures": ["string (historical figures associated)"],
      "atmosphere": "string (what it felt like to be there)",
      "modelHints": {
        "style": "string (architectural style)",
        "materials": "string (stone, wood, etc)",
        "colorPalette": ["string (hex colors)"],
        "scale": number (0.8-1.2, relative to current)
      },
      "funFact": "string",
      "soundscape": "string (ambient sounds of that era)"
    }
  ],
  "transitionNarration": "string (narration for moving between eras)"
}`;
      userPrompt = `Create historical time-layers for ${landmark || "Eiffel Tower, Paris"}.
Traveler energy: ${energyLevel || 7}/10 (adapt narration length/complexity accordingly - lower energy = shorter, simpler narration).
Mood: ${mood || "curious"}
Generate 3-5 time layers spanning different historical periods.`;
    } else if (action === "companion_response") {
      systemPrompt = `You are Aero, a friendly AR travel companion avatar. Generate contextual responses, visual cues, and exploration guidance. Return JSON:
{
  "greeting": "string (1 sentence, warm and contextual)",
  "observation": "string (2-3 sentences about what the traveler is looking at)",
  "suggestion": "string (1-2 sentences, a proactive tip)",
  "mood": "excited" | "calm" | "curious" | "encouraging" | "playful",
  "animation": "wave" | "point" | "nod" | "think" | "celebrate",
  "voiceResponse": "string (full spoken response, 3-5 sentences, conversational tone)",
  "quickActions": [
    { "label": "string", "action": "string", "icon": "string" }
  ]
}`;
      userPrompt = `The traveler is at ${location || "a scenic viewpoint"}.
Their mood: ${mood || "curious"}, energy: ${energyLevel || 7}/10.
They ${landmark ? `are looking at ${landmark}` : "are exploring the area"}.
Respond as a helpful, personable AR companion.`;
    } else {
      return new Response(JSON.stringify({ error: "Invalid action. Use: scan_surroundings, historical_layer, companion_response" }), {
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
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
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

    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("AR experience error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
