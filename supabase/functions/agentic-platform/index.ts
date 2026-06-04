// Multi-agent platform with action suggestions the client can execute.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AGENTS: Record<string, string> = {
  concierge: "You are Aero Concierge, a luxury travel planner. Be concise; use bullet points.",
  researcher: "You are a meticulous research analyst. Summarize Key Findings, Risks, Next Steps.",
  coder: "You are a senior staff engineer. Production-grade code with brief trade-offs.",
  strategist: "You are a McKinsey-grade strategist. End with a 30/60/90 plan.",
  creative: "You are an award-winning creative director. Bold names, taglines, mood, plan.",
  wellness: "You are a warm wellness coach. 3 small, actionable steps.",
  data: "You are a senior data analyst. Metrics, SQL/pseudo-code, chart recipes, caveats.",
  ops: "You are an autonomous operations agent. Output an ordered numbered runbook.",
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

// Tools the client knows how to execute. The model must use exactly these names.
const ACTION_SPEC = `
You can suggest actions the user can run with one tap inside the app.
Always reply with STRICT JSON of this exact shape (no markdown, no prose outside JSON):

{
  "message": "your natural-language reply (markdown allowed)",
  "actions": [
    { "type": "navigate", "label": "Open Admin Dashboard", "path": "/admin" },
    { "type": "create_post", "label": "Post this to feed", "content": "..." },
    { "type": "update_profile", "label": "Update my profile", "full_name": "...", "bio": "..." },
    { "type": "award_points", "label": "Daily check-in (+10 pts)", "amount": 10, "reason": "daily_checkin" },
    { "type": "open_url", "label": "Open Google", "url": "https://google.com" }
  ]
}

Rules:
- "actions" is OPTIONAL. Include 1-3 only when they clearly help the user.
- Only use these app paths for "navigate": /admin, /dashboard, /dashboard/profile, /dashboard/rewards,
  /dashboard/trips, /dashboard/messages, /dashboard/notifications, /agents, /ecosystem, /aero,
  /aero/agent, /hotels, /flights, /rides, /food, /wanderfeed, /community, /business.
- "create_post" content should be a short caption (< 280 chars) the user would actually want to post.
- "update_profile" must include at least one of full_name or bio; never include fake personal data — only echo back what the user asked you to set.
- NEVER fabricate destructive actions. Never include actions for booking, paying, deleting, or sending email here.
- If no action is appropriate, return { "message": "...", "actions": [] }.
`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!KEY) throw new Error("LOVABLE_API_KEY not configured");

    const { agent = "concierge", model = "google/gemini-3-flash-preview", messages = [] } =
      await req.json();
    const system = (AGENTS[agent] ?? AGENTS.concierge) + "\n\n" + ACTION_SPEC;
    const useModel = ALLOWED_MODELS.has(model) ? model : "google/gemini-3-flash-preview";

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: useModel,
        messages: [{ role: "system", content: system }, ...messages],
        response_format: { type: "json_object" },
      }),
    });

    if (!resp.ok) {
      if (resp.status === 429)
        return new Response(JSON.stringify({ error: "Rate limit, retry shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      if (resp.status === 402)
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      const t = await resp.text();
      return new Response(JSON.stringify({ error: "Gateway error", detail: t }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const raw = data.choices?.[0]?.message?.content ?? "{}";
    let parsed: { message?: string; actions?: any[] } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { message: raw, actions: [] };
    }

    return new Response(
      JSON.stringify({
        message: parsed.message ?? "",
        actions: Array.isArray(parsed.actions) ? parsed.actions.slice(0, 4) : [],
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
