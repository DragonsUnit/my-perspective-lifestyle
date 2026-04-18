// Edge function: fetch live aircraft states from OpenSky Network.
// Uses anonymous endpoint with a hard timeout to avoid 150s idle errors.
// (The OAuth token endpoint is unreachable from this runtime — connect timeouts.)

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const lamin = url.searchParams.get("lamin");
    const lomin = url.searchParams.get("lomin");
    const lamax = url.searchParams.get("lamax");
    const lomax = url.searchParams.get("lomax");

    let api = "https://opensky-network.org/api/states/all";
    if (lamin && lomin && lamax && lomax) {
      api += `?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;
    }

    // Hard 12s timeout so we never approach the 150s idle limit
    const res = await fetch(api, { signal: AbortSignal.timeout(12_000) });

    if (!res.ok) {
      const txt = await res.text();
      return new Response(
        JSON.stringify({ error: `OpenSky ${res.status}: ${txt.slice(0, 200)}` }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const data = await res.json();
    return new Response(JSON.stringify(data), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=20",
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const isTimeout = msg.includes("timed out") || msg.includes("aborted");
    return new Response(
      JSON.stringify({
        error: isTimeout ? "Upstream OpenSky request timed out" : msg,
      }),
      {
        status: isTimeout ? 504 : 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
