import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { interactions, reviews, messages, bookingHistory } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an AI sentiment analysis engine for a travel platform. Analyze traveler interactions, reviews, messages, and booking patterns to detect satisfaction levels and potential distress.

Return a JSON object with this structure:
{
  "overallSentiment": "positive" | "neutral" | "negative" | "critical",
  "sentimentScore": number (0-100, 100 being most positive),
  "confidenceLevel": number (0-100),
  "detectedEmotions": [
    { "emotion": "string", "intensity": "low" | "medium" | "high", "source": "string" }
  ],
  "alerts": [
    { "type": "dissatisfaction" | "distress" | "frustration" | "safety_concern" | "positive_highlight", "severity": "low" | "medium" | "high" | "critical", "description": "string", "suggestedAction": "string", "triggerSource": "string" }
  ],
  "recommendations": [
    { "action": "string", "priority": "low" | "medium" | "high" | "urgent", "type": "proactive_message" | "alternative_recommendation" | "safety_guidance" | "human_escalation" | "compensation", "details": "string" }
  ],
  "trendAnalysis": {
    "direction": "improving" | "stable" | "declining",
    "keyFactors": ["string"]
  },
  "summary": "string"
}`;

    const userPrompt = `Analyze the following traveler data for sentiment and potential issues:

Interactions: ${JSON.stringify(interactions || [])}
Reviews: ${JSON.stringify(reviews || [])}
Messages: ${JSON.stringify(messages || [])}
Booking History: ${JSON.stringify(bookingHistory || [])}

Provide a comprehensive sentiment analysis with actionable recommendations.`;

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
      return new Response(JSON.stringify({ error: "Sentiment analysis failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("No content in AI response");

    const analysis = JSON.parse(content);

    return new Response(JSON.stringify({ analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("sentiment analysis error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
