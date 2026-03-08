import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const { feedbackText, customerName, businessName, businessType } = await req.json();

    const prompt = `A guest named "${customerName}" just left positive feedback for "${businessName}" (${businessType}):

"${feedbackText}"

Generate:
1. A warm, heartfelt anonymized thank-you message from the property (don't use the guest's real name, use "dear guest" or similar)
2. A co-creation invitation suggesting they create a short video memory of their stay
3. Sentiment analysis score (0-1)

The tone should be genuine, warm, not corporate. Match the energy of their feedback.`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a warm hospitality voice. Generate heartfelt thank-you messages." },
          { role: "user", content: prompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "generate_thank_you",
            description: "Generate a thank-you response and co-creation invite",
            parameters: {
              type: "object",
              properties: {
                thank_you_message: { type: "string", description: "Warm thank-you message from property" },
                co_creation_invite: { type: "string", description: "Invitation to co-create a video memory" },
                sentiment_score: { type: "number", minimum: 0, maximum: 1 },
                sentiment: { type: "string", enum: ["positive", "very_positive", "neutral", "mixed"] },
                suggested_reply: { type: "string", description: "A suggested personal reply the partner could send" },
              },
              required: ["thank_you_message", "co_creation_invite", "sentiment_score", "sentiment", "suggested_reply"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "generate_thank_you" } },
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI error: ${status}`);
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : {
      thank_you_message: "Thank you, dear guest, for your kind words. Moments like these remind us why we do what we do.",
      co_creation_invite: "Would you like to co-create a short video memory of your stay? We'd love to capture those special moments together.",
      sentiment_score: 0.85,
      sentiment: "positive",
      suggested_reply: "We're so glad your stay was meaningful. Would you like to co-create a short video memory together?",
    };

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Voice thanks error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
