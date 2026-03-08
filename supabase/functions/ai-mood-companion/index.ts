import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, mood, energyLevel, location, currentItinerary, moodHistory, preferences } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "adapt_itinerary") {
      systemPrompt = `You are Aero, a caring AI travel companion who adapts plans based on how the traveler feels. You're warm, empathetic, and proactive. Return JSON:
{
  "greeting": "string (warm, empathetic acknowledgment of their mood, 1-2 sentences)",
  "adaptedSuggestions": [
    {
      "id": "string",
      "title": "string",
      "description": "string (2 sentences max)",
      "type": "activity" | "food" | "rest" | "wellness" | "social",
      "energyRequired": "low" | "medium" | "high",
      "duration": "string",
      "whyThisFitsYou": "string (1 sentence explaining why this matches their mood)",
      "icon": "coffee" | "sunset" | "walk" | "spa" | "food" | "music" | "sleep" | "yoga" | "beach" | "book"
    }
  ],
  "wellnessTip": "string (a gentle wellness reminder based on their energy)",
  "encouragement": "string (uplifting closing message, 1 sentence)"
}`;
      userPrompt = `The traveler is feeling: ${mood || "neutral"} with energy level ${energyLevel || 5}/10.
Location: ${location || "unknown"}
Current plans: ${JSON.stringify(currentItinerary || [])}
Their preferences from past trips: ${JSON.stringify(preferences || {})}

Suggest 4-6 adapted activities that match their current mood and energy. Be specific and local if location is given.`;
    } else if (action === "analyze_patterns") {
      systemPrompt = `You are Aero, analyzing a traveler's mood and energy patterns across trips to provide insights. Return JSON:
{
  "insights": [
    {
      "pattern": "string (observed pattern)",
      "description": "string (2 sentences explaining the pattern)",
      "recommendation": "string (actionable suggestion)"
    }
  ],
  "energyProfile": {
    "peakTime": "string (time of day they're most energetic)",
    "lowTime": "string (time they typically dip)",
    "avgEnergy": number,
    "travelStyle": "string (e.g. 'slow explorer', 'active adventurer')"
  },
  "personalizedTips": ["string (3-5 tips based on their unique patterns)"],
  "summary": "string (warm 2-3 sentence summary of their travel personality)"
}`;
      userPrompt = `Analyze this traveler's mood and energy history:
${JSON.stringify(moodHistory || [])}
Preferences: ${JSON.stringify(preferences || {})}
Find patterns and provide personalized insights.`;
    } else if (action === "checkin_response") {
      systemPrompt = `You are Aero, responding to a mood check-in with empathy and practical suggestions. Return JSON:
{
  "response": "string (warm, empathetic 2-3 sentence response to their mood)",
  "quickSuggestion": "string (one immediate thing they could do right now)",
  "moodEmoji": "string (single emoji that matches their mood)",
  "energyAdvice": "string (brief energy management tip)"
}`;
      userPrompt = `The traveler just checked in: Mood: "${mood}", Energy: ${energyLevel}/10. Location: ${location || "unknown"}. Time: ${new Date().toLocaleTimeString()}.
Respond warmly and give a quick suggestion.`;
    } else {
      return new Response(JSON.stringify({ error: "Invalid action. Use: adapt_itinerary, analyze_patterns, checkin_response" }), {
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

    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("mood companion error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
