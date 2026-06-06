// Live FX rates (USD base). Free source: open.er-api.com (no API key).
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

let CACHE: { ts: number; rates: Record<string, number> } | null = null;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    if (CACHE && Date.now() - CACHE.ts < 60 * 60 * 1000) {
      return new Response(JSON.stringify({ base: "USD", rates: CACHE.rates, cached: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const r = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!r.ok) throw new Error(`FX upstream ${r.status}`);
    const data = await r.json();
    const rates = data?.rates ?? {};
    CACHE = { ts: Date.now(), rates };

    return new Response(JSON.stringify({ base: "USD", rates }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "fx error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
