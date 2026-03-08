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
    const { action } = body;

    // Generate suggested voice script for a micro package
    if (action === "generate-script") {
      const { packageTitle, packageDescription, moodTriggers, businessName } = body;

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content: "You are a friendly AI travel companion voice. Write short, natural, conversational scripts (2-3 sentences) that suggest micro-experiences to travelers. Sound like a friend, not a salesperson. Use the traveler's current mood to make it feel personalized.",
            },
            {
              role: "user",
              content: `Create a companion voice script for this micro-package:
Business: ${businessName}
Package: ${packageTitle}
Description: ${packageDescription || "No description"}
Mood triggers: ${moodTriggers?.join(", ") || "any"}

Write 3 variations for different mood contexts.`,
            },
          ],
          tools: [{
            type: "function",
            function: {
              name: "generate_scripts",
              description: "Return voice script variations for the companion",
              parameters: {
                type: "object",
                properties: {
                  scripts: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        mood_context: { type: "string" },
                        script: { type: "string" },
                      },
                      required: ["mood_context", "script"],
                    },
                  },
                },
                required: ["scripts"],
              },
            },
          }],
          tool_choice: { type: "function", function: { name: "generate_scripts" } },
        }),
      });

      if (!aiResponse.ok) {
        const status = aiResponse.status;
        if (status === 429) return new Response(JSON.stringify({ error: "Rate limited." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI error: ${status}`);
      }

      const aiData = await aiResponse.json();
      const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
      const result = toolCall ? JSON.parse(toolCall.function.arguments) : { scripts: [{ mood_context: "relaxed", script: `You seem relaxed — ${packageTitle} at ${businessName} would be perfect right now.` }] };

      return new Response(JSON.stringify({ success: true, ...result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Track conversion event
    if (action === "track-conversion") {
      const { packageId, businessId, mood, energy, eventType } = body;

      await supabase.from("micro_package_conversions").insert({
        package_id: packageId,
        business_id: businessId,
        user_id: userData.user.id,
        mood_at_trigger: mood || null,
        energy_at_trigger: energy || null,
        action: eventType || "impression",
      });

      // Update counters
      const field = eventType === "conversion" ? "total_conversions" : "total_impressions";
      const { data: pkg } = await supabase.from("micro_packages").select(field).eq("id", packageId).single();
      if (pkg) {
        await supabase.from("micro_packages").update({ [field]: (pkg[field] || 0) + 1 }).eq("id", packageId);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Micro package error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
