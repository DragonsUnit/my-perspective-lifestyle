import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { services, business_type } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const prompt = `You are a travel industry pricing optimization AI. Analyze these services and suggest optimal pricing.

Business Type: ${business_type}

Services:
${services.map((s: any) => `- ${s.title}: Current $${s.base_price}, ${s.total_bookings} bookings, Rating: ${s.average_rating || 'N/A'}`).join('\n')}

For each service, provide pricing recommendations based on:
1. Demand patterns (booking frequency)
2. Quality indicators (ratings)
3. Market positioning
4. Seasonal considerations

Return a JSON array with suggestions.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a pricing optimization expert. Always respond with valid JSON." },
          { role: "user", content: prompt }
        ],
        tools: [{
          type: "function",
          function: {
            name: "pricing_suggestions",
            description: "Generate pricing suggestions for services",
            parameters: {
              type: "object",
              properties: {
                suggestions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      service_id: { type: "string" },
                      service_title: { type: "string" },
                      current_price: { type: "number" },
                      suggested_price: { type: "number" },
                      change_percentage: { type: "number" },
                      demand_score: { type: "number" },
                      reasoning: { type: "string" },
                      confidence: { type: "number" }
                    },
                    required: ["service_id", "service_title", "current_price", "suggested_price", "change_percentage", "demand_score", "reasoning", "confidence"]
                  }
                }
              },
              required: ["suggestions"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "pricing_suggestions" } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI error:", errorText);
      throw new Error("Failed to get AI response");
    }

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall?.function?.arguments) {
      const suggestions = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(suggestions), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ suggestions: [] }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
