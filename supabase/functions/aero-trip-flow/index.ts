// One-Flow Planning + Smart Timing Engine
// Generates a complete trip (flight, hotel, taxi, food, experience) timed perfectly,
// personalized via Travel DNA + memory.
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

    const auth = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { destination, startDate, endDate, travelers = 1, budget, notes } = await req.json();
    if (!destination) return new Response(JSON.stringify({ error: "destination required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const [{ data: dna }, { data: memory }] = await Promise.all([
      supabase.from("travel_dna").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("user_memory").select("kind,key,value").eq("user_id", user.id).limit(40),
    ]);

    const systemPrompt = `You are Aero's Smart Timing Engine. Build a single, perfectly-timed trip plan.
Output STRICT JSON via the make_trip_plan tool. Use realistic local prices in USD.
Sequence items so timing feels seamless: arrival flight → airport taxi (lands+45m) → hotel check-in (taxi+arrival_buffer) → light food delivery 30m after check-in → next-day experience, etc.
Personalize using the user's DNA + memory. Keep total within budget if given. 5-9 items max.`;

    const userPrompt = `Destination: ${destination}
Dates: ${startDate ?? "flexible"} → ${endDate ?? "flexible"}
Travelers: ${travelers}
Budget: ${budget ? `$${budget} USD` : "open"}
Extra notes: ${notes ?? "none"}
DNA: ${JSON.stringify(dna ?? {})}
Memory: ${JSON.stringify(memory ?? [])}`;

    const tool = {
      type: "function",
      function: {
        name: "make_trip_plan",
        description: "Return a complete, time-sequenced trip plan.",
        parameters: {
          type: "object",
          properties: {
            summary: { type: "string" },
            total_estimate: { type: "number" },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  kind: { type: "string", enum: ["flight", "hotel", "taxi", "food", "experience", "gift"] },
                  title: { type: "string" },
                  description: { type: "string" },
                  scheduled_at: { type: "string", description: "ISO 8601 datetime" },
                  duration_minutes: { type: "number" },
                  price: { type: "number" },
                },
                required: ["kind", "title", "description", "scheduled_at", "duration_minutes", "price"],
                additionalProperties: false,
              },
            },
          },
          required: ["summary", "total_estimate", "items"],
          additionalProperties: false,
        },
      },
    };

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
        tools: [tool],
        tool_choice: { type: "function", function: { name: "make_trip_plan" } },
      }),
    });

    if (!aiResp.ok) {
      if (aiResp.status === 429) return new Response(JSON.stringify({ error: "Rate limit" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (aiResp.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await aiResp.text();
      return new Response(JSON.stringify({ error: "AI gateway error", detail: t }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const aiJson = await aiResp.json();
    const args = aiJson.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!args) throw new Error("no tool call");
    const plan = JSON.parse(args);

    // Persist
    const { data: planRow, error: planErr } = await supabase.from("trip_plans").insert({
      user_id: user.id,
      destination,
      start_date: startDate ?? null,
      end_date: endDate ?? null,
      travelers,
      budget: budget ?? null,
      summary: plan.summary,
      total_estimate: plan.total_estimate,
      status: "draft",
    }).select().single();
    if (planErr) throw planErr;

    const items = (plan.items ?? []).map((it: any, i: number) => ({
      plan_id: planRow.id,
      user_id: user.id,
      kind: it.kind,
      title: it.title,
      description: it.description,
      scheduled_at: it.scheduled_at,
      duration_minutes: it.duration_minutes,
      price: it.price,
      currency: "USD",
      sort_order: i,
    }));
    if (items.length) {
      const { error: itemsErr } = await supabase.from("trip_plan_items").insert(items);
      if (itemsErr) throw itemsErr;
    }

    return new Response(JSON.stringify({ plan: planRow, items }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("aero-trip-flow", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
