// Trip Guardian — generates a contextual proactive event/alert based on current bookings/state
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const [{ data: tripState }, { data: dna }] = await Promise.all([
      supabase.from("user_trip_state").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("travel_dna").select("*").eq("user_id", user.id).maybeSingle(),
    ]);

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are Trip Guardian. Predict ONE realistic proactive care event the user may need RIGHT NOW (flight delay, weather, driver late, check-in shift, nearby tip). Be specific and actionable." },
          { role: "user", content: `Trip state: ${JSON.stringify(tripState ?? {})}\nDNA: ${JSON.stringify(dna ?? {})}\nLocal time: ${new Date().toISOString()}` },
        ],
        tools: [{ type: "function", function: { name: "guardian_event", parameters: {
          type: "object",
          properties: {
            event_kind: { type: "string", enum: ["flight_delay","weather","driver_late","checkin_shift","reroute","health","nearby_tip"] },
            severity: { type: "string", enum: ["info","warn","critical"] },
            title: { type: "string" },
            body: { type: "string" },
            suggested_action: { type: "string" },
          },
          required: ["event_kind","severity","title","body","suggested_action"],
          additionalProperties: false,
        } } }],
        tool_choice: { type: "function", function: { name: "guardian_event" } },
      }),
    });
    if (!aiResp.ok) {
      if (aiResp.status === 429) return new Response(JSON.stringify({ error: "Rate limit" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (aiResp.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await aiResp.text();
      return new Response(JSON.stringify({ error: "AI error", detail: t }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const aiJson = await aiResp.json();
    const args = JSON.parse(aiJson.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments ?? "{}");

    const { data, error } = await supabase.from("guardian_events").insert({
      user_id: user.id,
      event_kind: args.event_kind,
      severity: args.severity,
      title: args.title,
      body: args.body,
      suggested_action: args.suggested_action,
    }).select().single();
    if (error) throw error;

    return new Response(JSON.stringify({ event: data }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("aero-guardian", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
