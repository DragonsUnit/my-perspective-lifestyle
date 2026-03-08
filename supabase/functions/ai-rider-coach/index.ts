import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { riderName, totalDeliveries, rating, recentStats, weeklyData } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = `You are an AI delivery performance coach for a food delivery platform called Aero Rider. 
You analyze rider delivery data and provide actionable insights, tips, and motivation.
Be concise, encouraging, and data-driven. Use emojis sparingly.
Return a JSON object using the tool provided.`;

    const userPrompt = `Analyze this rider's performance and give coaching insights:
- Rider: ${riderName}
- Total Deliveries: ${totalDeliveries}
- Rating: ${rating}/5
- Recent Stats: ${JSON.stringify(recentStats)}
- Weekly Trend: ${JSON.stringify(weeklyData)}

Provide performance analysis, improvement tips, earning optimization strategies, and a motivational summary.`;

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
        tools: [{
          type: "function",
          function: {
            name: "rider_insights",
            description: "Return structured rider performance insights",
            parameters: {
              type: "object",
              properties: {
                performanceScore: { type: "number", description: "Overall score 0-100" },
                performanceLabel: { type: "string", description: "e.g. Excellent, Good, Improving" },
                highlights: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      value: { type: "string" },
                      trend: { type: "string", enum: ["up", "down", "stable"] },
                    },
                    required: ["title", "value", "trend"],
                  },
                },
                tips: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      category: { type: "string", enum: ["speed", "earnings", "rating", "efficiency"] },
                      tip: { type: "string" },
                      impact: { type: "string", enum: ["high", "medium", "low"] },
                    },
                    required: ["category", "tip", "impact"],
                  },
                },
                earningsForecast: { type: "string", description: "Projected weekly earnings insight" },
                motivationalMessage: { type: "string" },
                peakHours: {
                  type: "array",
                  items: { type: "string" },
                  description: "Suggested best hours to work",
                },
              },
              required: ["performanceScore", "performanceLabel", "highlights", "tips", "earningsForecast", "motivationalMessage", "peakHours"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "rider_insights" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const insights = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify({ insights }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("No structured response from AI");
  } catch (e) {
    console.error("rider-ai-coach error:", e);
    return new Response(JSON.stringify({ error: e.message || "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
