import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { interests, travelStyle } = await req.json();

    console.log("Generating destination suggestions for:", { interests, travelStyle });

    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const budgetDescription = travelStyle === "budget" 
      ? "budget-friendly destinations with affordable options"
      : travelStyle === "luxury" 
        ? "luxury destinations with premium experiences"
        : "mid-range destinations with good value";

    const systemPrompt = `You are an expert travel advisor. Based on the user's interests and budget preferences, suggest 6 amazing travel destinations.

Your response should be in JSON format:
{
  "destinations": [
    {
      "name": "City, Country",
      "tagline": "A short catchy tagline (max 6 words)",
      "description": "A compelling 1-2 sentence description of why this destination is perfect for their interests",
      "matchScore": 95,
      "bestTime": "Best months to visit",
      "avgDailyCost": 150,
      "highlights": ["highlight1", "highlight2", "highlight3"],
      "imageQuery": "search query for a representative image of this destination"
    }
  ]
}

Make sure:
- matchScore is between 70-100, reflecting how well the destination matches their interests
- avgDailyCost reflects realistic daily costs for the travel style
- Destinations are diverse (different continents/regions when possible)
- Each destination genuinely matches the listed interests`;

    const userPrompt = `Suggest 6 travel destinations for someone who is interested in: ${interests.join(", ")}.

They prefer ${budgetDescription}.

Provide diverse, exciting destinations that match these specific interests well.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI API error:", errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI service unavailable. Please try again later." }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    console.log("AI response received");

    const content = data.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in AI response");
    }

    let suggestions;
    try {
      suggestions = JSON.parse(content);
    } catch (e) {
      console.error("Failed to parse AI response as JSON:", content);
      throw new Error("Invalid response format from AI");
    }

    return new Response(
      JSON.stringify(suggestions),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in suggest-destinations function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
