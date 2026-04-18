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
    const lamin = parseFloat(url.searchParams.get("lamin") ?? "-90");
    const lomin = parseFloat(url.searchParams.get("lomin") ?? "-180");
    const lamax = parseFloat(url.searchParams.get("lamax") ?? "90");
    const lomax = parseFloat(url.searchParams.get("lomax") ?? "180");

    // Center + radius (nm) bounding the requested box
    const lat = (lamin + lamax) / 2;
    const lon = (lomin + lomax) / 2;
    const latSpanKm = Math.abs(lamax - lamin) * 111;
    const lonSpanKm =
      Math.abs(lomax - lomin) * 111 * Math.cos((lat * Math.PI) / 180);
    const radiusKm = Math.max(latSpanKm, lonSpanKm) / 2;
    let radiusNm = Math.ceil(radiusKm / 1.852);
    if (!isFinite(radiusNm) || radiusNm <= 0) radiusNm = 250;
    if (radiusNm > 250) radiusNm = 250; // adsb.lol max

    const api = `https://api.adsb.lol/v2/point/${lat}/${lon}/${radiusNm}`;

    const res = await fetch(api, {
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      const txt = await res.text();
      return new Response(
        JSON.stringify({ error: `adsb.lol ${res.status}: ${txt.slice(0, 200)}` }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const data = await res.json();
    const aircraft = Array.isArray(data?.ac) ? data.ac : [];

    // Map adsb.lol → OpenSky `states` tuple shape
    // [icao24, callsign, origin_country, time_position, last_contact,
    //  longitude, latitude, baro_altitude, on_ground, velocity, true_track,
    //  vertical_rate, sensors, geo_altitude, squawk, spi, position_source]
    const states = aircraft
      .filter((a: any) => typeof a.lat === "number" && typeof a.lon === "number")
      .map((a: any) => [
        (a.hex ?? "").toLowerCase(),
        (a.flight ?? "").toString().trim() || null,
        a.r?.split("-")?.[0] ?? "Unknown",
        Math.floor(Date.now() / 1000),
        Math.floor(Date.now() / 1000),
        a.lon,
        a.lat,
        typeof a.alt_baro === "number" ? a.alt_baro * 0.3048 : null,
        a.alt_baro === "ground",
        typeof a.gs === "number" ? a.gs * 0.514444 : null, // knots → m/s
        typeof a.track === "number" ? a.track : null,
        typeof a.baro_rate === "number" ? a.baro_rate * 0.00508 : null, // ft/min → m/s
        null,
        typeof a.alt_geom === "number" ? a.alt_geom * 0.3048 : null,
        a.squawk ?? null,
        false,
        0,
      ]);

    return new Response(
      JSON.stringify({ time: Math.floor(Date.now() / 1000), states }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=15",
        },
      },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const isTimeout = msg.includes("timed out") || msg.includes("aborted");
    return new Response(
      JSON.stringify({
        error: isTimeout ? "Upstream flight API timed out" : msg,
      }),
      {
        status: isTimeout ? 504 : 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
