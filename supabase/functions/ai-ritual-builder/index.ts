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

    const { mood, energyLevel, businessType, businessName } = await req.json();

    const prompt = `You are a hospitality ritual designer for "${businessName}" (${businessType}). A guest is arriving with mood: "${mood}" and energy level: ${energyLevel}/100.

Create a warm, personalized welcome ritual. Include:
1. 3-5 specific ritual items (physical preparations in the room/space)
2. A warm welcome message to be delivered by the companion AI
3. Timing suggestions for each item

Consider cultural sensitivity, the guest's energy state, and the business type.`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a warm, culturally-aware hospitality ritual designer." },
          { role: "user", content: prompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "create_ritual",
            description: "Create a welcome ritual for an arriving guest",
            parameters: {
              type: "object",
              properties: {
                ritual_name: { type: "string", description: "Short name for this ritual" },
                ritual_items: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      item: { type: "string" },
                      description: { type: "string" },
                      timing: { type: "string" },
                      emoji: { type: "string" },
                    },
                    required: ["item", "description", "timing", "emoji"],
                  },
                },
                welcome_message: { type: "string", description: "Warm message from property to guest" },
                branding_tone: { type: "string", enum: ["warm", "professional", "playful", "spiritual", "adventurous"] },
              },
              required: ["ritual_name", "ritual_items", "welcome_message", "branding_tone"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "create_ritual" } },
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
    const ritual = toolCall ? JSON.parse(toolCall.function.arguments) : {
      ritual_name: "Gentle Welcome",
      ritual_items: [
        { item: "Cool towel", description: "Chilled eucalyptus towel at entrance", timing: "On arrival", emoji: "🧊" },
        { item: "Welcome drink", description: "Fresh coconut water or herbal tea", timing: "Within 5 minutes", emoji: "🥥" },
        { item: "Room note", description: "Handwritten welcome note with local tips", timing: "Pre-placed", emoji: "📝" },
      ],
      welcome_message: "Welcome! We've prepared everything to help you unwind. Take your time settling in — we're here whenever you're ready.",
      branding_tone: "warm",
    };

    return new Response(JSON.stringify({ success: true, ritual }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Ritual builder error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
