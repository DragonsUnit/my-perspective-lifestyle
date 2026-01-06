import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { destination, duration, travelers, budget, interests, travelStyle } = await req.json();

    console.log("Generating trip plan for:", { destination, duration, travelers, budget, interests, travelStyle });

    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const systemPrompt = `You are an expert travel planner with extensive knowledge of destinations worldwide. Create detailed, personalized trip itineraries that are practical, exciting, and tailored to the traveler's preferences.

Your responses should be in JSON format with the following structure:
{
  "tripName": "A catchy name for the trip",
  "summary": "A brief 2-3 sentence overview of the trip",
  "highlights": ["highlight1", "highlight2", "highlight3"],
  "estimatedBudget": {
    "accommodation": number,
    "food": number,
    "activities": number,
    "transportation": number,
    "total": number
  },
  "packingList": ["item1", "item2", ...],
  "tips": ["tip1", "tip2", ...],
  "dailyItinerary": [
    {
      "day": 1,
      "title": "Day title",
      "description": "Overview of the day",
      "activities": [
        {
          "time": "09:00",
          "activity": "Activity name",
          "description": "What to do",
          "location": "Where",
          "duration": "2 hours",
          "cost": "$50"
        }
      ],
      "meals": {
        "breakfast": "Recommendation",
        "lunch": "Recommendation",
        "dinner": "Recommendation"
      }
    }
  ]
}`;

    const userPrompt = `Plan a ${duration}-day trip to ${destination} for ${travelers} traveler(s).

Budget: ${budget}
Interests: ${interests.join(", ")}
Travel Style: ${travelStyle}

Create a comprehensive day-by-day itinerary with specific recommendations for activities, restaurants, and experiences that match these preferences. Include practical tips and a packing list.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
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
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    console.log("AI response received");

    const content = data.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in AI response");
    }

    // Parse the JSON response
    let tripPlan;
    try {
      tripPlan = JSON.parse(content);
    } catch (e) {
      console.error("Failed to parse AI response as JSON:", content);
      throw new Error("Invalid response format from AI");
    }

    return new Response(
      JSON.stringify({ tripPlan }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in ai-trip-planner function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
