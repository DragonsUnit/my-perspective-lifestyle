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
    const { reviews, business_name } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const prompt = `Analyze these reviews for "${business_name || "this business"}" and provide a comprehensive summary.

Reviews:
${JSON.stringify(reviews?.slice(0, 50) || [], null, 2)}

Summarize into clear insights for a traveler deciding whether to book.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a review analysis AI." },
          { role: "user", content: prompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "review_summary",
            description: "Return a structured review summary",
            parameters: {
              type: "object",
              properties: {
                overall_rating: { type: "number" },
                total_reviews: { type: "number" },
                summary: { type: "string" },
                pros: { type: "array", items: { type: "string" } },
                cons: { type: "array", items: { type: "string" } },
                best_for: { type: "array", items: { type: "string" } },
                not_ideal_for: { type: "array", items: { type: "string" } },
                trending_sentiment: { type: "string" },
                key_phrases: { type: "array", items: { type: "string" } },
              },
              required: ["overall_rating", "summary", "pros", "cons", "best_for", "trending_sentiment"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "review_summary" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : { overall_rating: 0, summary: "No reviews to analyze", pros: [], cons: [], best_for: [], trending_sentiment: "neutral" };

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
