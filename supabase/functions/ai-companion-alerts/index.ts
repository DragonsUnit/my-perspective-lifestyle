import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "generate_alerts") {
      systemPrompt = `You are Aero, a proactive AI travel companion that generates gentle, timely alerts to help travelers. You provide comfort nudges, weather warnings, energy tips, safety suggestions, and activity reminders. Be warm, concise, and actionable.

Return JSON:
{
  "alerts": [
    {
      "id": "string (unique short id)",
      "type": "weather" | "energy" | "safety" | "health" | "activity" | "crowd",
      "priority": "low" | "medium" | "high",
      "title": "string (short, 5-8 words)",
      "message": "string (conversational, 1-2 sentences, as if spoken gently)",
      "suggestion": "string (actionable alternative or tip, 1 sentence)",
      "icon": "cloud-rain" | "battery-low" | "shield" | "heart-pulse" | "map-pin" | "users" | "sun" | "wind" | "thermometer" | "coffee",
      "expiresInMinutes": number (how long this alert stays relevant, 15-120),
      "dismissable": boolean
    }
  ],
  "companionMessage": "string (a warm overall status message from Aero, 1 sentence)"
}

Generate 2-5 contextually relevant alerts. Be specific to the traveler's situation. Each alert should feel like a friend gently tapping their shoulder.`;

      userPrompt = `Generate proactive companion alerts for this traveler:
- Current mood: ${context?.mood || "unknown"}
- Energy level: ${context?.energyLevel || "unknown"}/10
- Location: ${context?.location || "unknown"}
- Local time: ${context?.localTime || new Date().toLocaleTimeString()}
- Weather conditions: ${context?.weather || "unknown"}
- Steps today: ${context?.steps || "unknown"}
- Current activity: ${context?.currentActivity || "exploring"}
- Trip day: ${context?.tripDay || "unknown"}
- Recent mood trend: ${context?.moodTrend || "stable"}
- Nearby safety signals: ${context?.safetySignals || "none"}
- Upcoming plans: ${JSON.stringify(context?.upcomingPlans || [])}

Generate relevant, timely alerts. Only include alerts that would genuinely help right now.`;
    } else if (action === "respond_to_alert") {
      systemPrompt = `You are Aero, responding to a traveler's reaction to a proactive alert. Be conversational and helpful. Return JSON:
{
  "response": "string (warm 1-2 sentence follow-up)",
  "adjustedPlan": "string (optional: what changes if they accept the suggestion)",
  "alternativeAction": "string (another option if they're unsure)"
}`;
      userPrompt = `The traveler received this alert: "${context?.alertTitle}"
Alert message: "${context?.alertMessage}"
Their response: "${context?.userResponse}"
Current mood: ${context?.mood || "neutral"}, Energy: ${context?.energyLevel || 5}/10

Provide a helpful follow-up.`;
    } else {
      return new Response(JSON.stringify({ error: "Invalid action. Use: generate_alerts, respond_to_alert" }), {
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
    console.error("companion alerts error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
