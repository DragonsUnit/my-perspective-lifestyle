import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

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

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !userData.user) throw new Error("Unauthorized");

    const body = await req.json();
    const { businessId, bookingId, customerName, customerEmail, arrivalDate, flightDuration, previousTrips, selfReportedData } = body;

    const prompt = `You are a hospitality AI assistant. Predict the mood and energy level of an arriving guest based on the following data:

Guest: ${customerName}
Arrival Date: ${arrivalDate}
Flight Duration: ${flightDuration || "Unknown"} hours
Previous Trip History: ${previousTrips ? JSON.stringify(previousTrips) : "No data"}
Self-Reported Preferences: ${selfReportedData ? JSON.stringify(selfReportedData) : "None"}

Analyze and predict:
1. Their likely mood upon arrival (one of: excited, tired, stressed, relaxed, neutral, anxious, adventurous)
2. Their energy level (0-100)
3. A confidence score (0-1)
4. Key factors that influenced your prediction
5. A personalized welcome ritual suggestion`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a hospitality mood prediction AI. Always respond with structured predictions." },
          { role: "user", content: prompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "predict_guest_mood",
            description: "Return predicted mood and energy for an arriving guest",
            parameters: {
              type: "object",
              properties: {
                predicted_mood: { type: "string", enum: ["excited", "tired", "stressed", "relaxed", "neutral", "anxious", "adventurous"] },
                predicted_energy: { type: "integer", minimum: 0, maximum: 100 },
                confidence_score: { type: "number", minimum: 0, maximum: 1 },
                factors: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      factor: { type: "string" },
                      impact: { type: "string", enum: ["positive", "negative", "neutral"] },
                      weight: { type: "number" },
                    },
                    required: ["factor", "impact", "weight"],
                  },
                },
                suggested_welcome: { type: "string" },
              },
              required: ["predicted_mood", "predicted_energy", "confidence_score", "factors", "suggested_welcome"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "predict_guest_mood" } },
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
    const prediction = toolCall ? JSON.parse(toolCall.function.arguments) : {
      predicted_mood: "neutral",
      predicted_energy: 50,
      confidence_score: 0.5,
      factors: [{ factor: "Insufficient data", impact: "neutral", weight: 1 }],
      suggested_welcome: "Prepare a standard welcome with refreshments.",
    };

    const { data: saved, error: insertError } = await supabase
      .from("guest_mood_predictions")
      .insert({
        business_id: businessId,
        booking_id: bookingId || null,
        customer_name: customerName,
        customer_email: customerEmail || null,
        arrival_date: arrivalDate,
        predicted_mood: prediction.predicted_mood,
        predicted_energy: prediction.predicted_energy,
        confidence_score: prediction.confidence_score,
        factors: prediction.factors,
        suggested_welcome: prediction.suggested_welcome,
        status: "upcoming",
      })
      .select()
      .single();

    if (insertError) throw new Error(`DB insert failed: ${insertError.message}`);

    return new Response(JSON.stringify({ success: true, prediction: saved }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Guest mood predictor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
