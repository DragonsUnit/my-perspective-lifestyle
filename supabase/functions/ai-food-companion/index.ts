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
    const { location, allergies, dietary_preferences, religious_restrictions, budget, meal_type } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const prompt = `You are an expert AI food and diet companion for travelers. Based on the following preferences, recommend 5 local food options.

Location: ${location || "Unknown"}
Allergies: ${allergies?.join(", ") || "None"}
Dietary Preferences: ${dietary_preferences?.join(", ") || "None"}
Religious Restrictions: ${religious_restrictions || "None"}
Budget: ${budget || "Medium"}
Meal Type: ${meal_type || "Any"}

Return a JSON object with this exact structure:
{
  "recommendations": [
    {
      "name": "Dish Name",
      "restaurant": "Restaurant/Place Name",
      "cuisine": "Cuisine Type",
      "description": "Brief description",
      "price_range": "$-$$$$",
      "safety_score": 1-10,
      "allergen_warning": "Any warnings or 'None'",
      "dietary_match": ["vegan", "halal", etc],
      "local_tip": "A local tip about this dish"
    }
  ],
  "safety_tips": ["tip1", "tip2"],
  "local_etiquette": "Brief dining etiquette for the location"
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a food safety and recommendation AI. Always return valid JSON." },
          { role: "user", content: prompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "food_recommendations",
            description: "Return food recommendations for a traveler",
            parameters: {
              type: "object",
              properties: {
                recommendations: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      restaurant: { type: "string" },
                      cuisine: { type: "string" },
                      description: { type: "string" },
                      price_range: { type: "string" },
                      safety_score: { type: "number" },
                      allergen_warning: { type: "string" },
                      dietary_match: { type: "array", items: { type: "string" } },
                      local_tip: { type: "string" },
                    },
                    required: ["name", "restaurant", "cuisine", "description", "price_range", "safety_score"],
                  },
                },
                safety_tips: { type: "array", items: { type: "string" } },
                local_etiquette: { type: "string" },
              },
              required: ["recommendations", "safety_tips", "local_etiquette"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "food_recommendations" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Usage limit reached. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : { recommendations: [], safety_tips: [], local_etiquette: "" };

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
