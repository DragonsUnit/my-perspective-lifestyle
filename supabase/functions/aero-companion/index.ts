import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { messages, conversationId } = await req.json();

    // Pull memory + trip state for personalization
    const [{ data: memory }, { data: tripState }, { data: alerts }] = await Promise.all([
      supabase.from("user_memory").select("kind,key,value").eq("user_id", user.id).limit(50),
      supabase.from("user_trip_state").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("smart_alerts").select("kind,title").eq("user_id", user.id).eq("is_dismissed", false).limit(5),
    ]);

    const now = new Date();
    const hour = now.getHours();
    const tod = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

    const systemPrompt = `You are Aero, a warm, proactive AI travel companion (NOT a booking engine).
Be concise, friendly, human-like. Use emojis sparingly.

Context:
- Time of day: ${tod}
- Trip phase: ${tripState?.phase ?? "planning"}
- Destination: ${tripState?.current_destination ?? "unspecified"}
- User memory: ${JSON.stringify(memory ?? [])}
- Active alerts: ${JSON.stringify(alerts ?? [])}

Principles:
- Always show FINAL prices upfront with breakdowns when relevant.
- Mention authenticity / confidence scores for any listing you suggest.
- Offer one-tap actions: Book, Save, View Details.
- Adapt to the user's trip phase: planning → suggest plans; booked → reminders; traveling → proactive nearby tips; completed → memories.
- Keep replies under ~120 words unless asked for detail. Use short bullet lists.`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, ...(messages ?? [])],
        stream: true,
      }),
    });

    if (!resp.ok) {
      if (resp.status === 429) return new Response(JSON.stringify({ error: "Rate limit, please try again." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (resp.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await resp.text();
      return new Response(JSON.stringify({ error: "AI gateway error", detail: t }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(resp.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
  } catch (e) {
    console.error("aero-companion error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
