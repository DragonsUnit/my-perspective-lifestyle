import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { location, need, budget, group_size, preferences, services } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const prompt = `You are an AI business matchmaker for travelers. Given the traveler's needs and available services, recommend the best matches.

Location: ${location || "Unknown"}
Need: ${need || "General assistance"}
Budget: ${budget || "Medium"}
Group Size: ${group_size || 1}
Preferences: ${preferences?.join(", ") || "None"}

Available services from verified businesses:
${JSON.stringify(services?.slice(0, 20) || [], null, 2)}

Match the traveler with the best local services. If no services are provided, suggest what types of businesses they should look for.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a travel business matchmaking AI." },
          { role: "user", content: prompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "business_matches",
            description: "Return matched businesses for the traveler",
            parameters: {
              type: "object",
              properties: {
                matches: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      service_id: { type: "string" },
                      business_name: { type: "string" },
                      service_title: { type: "string" },
                      match_score: { type: "number" },
                      match_reason: { type: "string" },
                      price_range: { type: "string" },
                      highlights: { type: "array", items: { type: "string" } },
                    },
                    required: ["business_name", "service_title", "match_score", "match_reason"],
                  },
                },
                suggestion: { type: "string" },
              },
              required: ["matches", "suggestion"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "business_matches" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : { matches: [], suggestion: "" };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
