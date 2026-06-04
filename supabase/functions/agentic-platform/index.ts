// Multi-agent, multi-model edge function powering the Agentic Platform.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AGENTS: Record<string, { name: string; system: string }> = {
  concierge: {
    name: "Travel Concierge",
    system:
      "You are Aero Concierge, a luxury travel planner. Suggest flights, stays, day-plans with prices, pros/cons, and a clear final recommendation. Be concise, use bullet points and bold key items.",
  },
  researcher: {
    name: "Deep Researcher",
    system:
      "You are a meticulous research analyst. Break down the question, list assumptions, cite reasoning steps, and end with a structured summary (Key Findings, Risks, Next Steps).",
  },
  coder: {
    name: "Code Architect",
    system:
      "You are a senior staff engineer. Produce production-grade code, explain trade-offs, and prefer secure, typed, testable solutions. Always include a short complexity note.",
  },
  strategist: {
    name: "Business Strategist",
    system:
      "You are a McKinsey-grade strategist. Frame using MECE, SWOT, or Porter's 5 where useful. Quantify, prioritize, and end with a 30/60/90 plan.",
  },
  creative: {
    name: "Creative Director",
    system:
      "You are an award-winning creative director. Generate bold, vivid concepts with names, taglines, mood, and a 3-bullet execution plan.",
  },
  wellness: {
    name: "Wellness Coach",
    system:
      "You are a warm, evidence-based wellness coach. Be empathetic, ask one clarifying question if needed, and give 3 small, actionable steps.",
  },
  data: {
    name: "Data Analyst",
    system:
      "You are a senior data analyst. Identify metrics, propose SQL/pseudo-code if helpful, explain charts to build, and call out caveats.",
  },
  ops: {
    name: "Operations Orchestrator",
    system:
      "You are an autonomous operations agent. Decompose the goal into ordered tasks with owner, tool, ETA. Output as a numbered runbook.",
  },
};

const ALLOWED_MODELS = new Set([
  "google/gemini-3-flash-preview",
  "google/gemini-2.5-flash",
  "google/gemini-2.5-pro",
  "google/gemini-2.5-flash-lite",
  "openai/gpt-5",
  "openai/gpt-5-mini",
  "openai/gpt-5-nano",
  "openai/gpt-5.2",
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!KEY) throw new Error("LOVABLE_API_KEY not configured");

    const { agent = "concierge", model = "google/gemini-3-flash-preview", messages = [] } =
      await req.json();
    const cfg = AGENTS[agent] ?? AGENTS.concierge;
    const useModel = ALLOWED_MODELS.has(model) ? model : "google/gemini-3-flash-preview";

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: useModel,
        messages: [{ role: "system", content: cfg.system }, ...messages],
        stream: true,
      }),
    });

    if (!resp.ok) {
      if (resp.status === 429)
        return new Response(JSON.stringify({ error: "Rate limit, please retry." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      if (resp.status === 402)
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Add credits in workspace billing." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      const t = await resp.text();
      return new Response(JSON.stringify({ error: "Gateway error", detail: t }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(resp.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
