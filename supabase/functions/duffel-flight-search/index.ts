// Duffel flight offers search
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const DUFFEL_KEY = Deno.env.get("DUFFEL_API_KEY")!;
const BASE = "https://api.duffel.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!DUFFEL_KEY) {
      return new Response(JSON.stringify({ error: "Duffel API key missing" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { origin, destination, departureDate, returnDate, adults = 1, cabinClass = "economy" } = await req.json();
    if (!origin || !destination || !departureDate) {
      return new Response(JSON.stringify({ error: "origin, destination, departureDate required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const slices = [{ origin, destination, departure_date: departureDate }];
    if (returnDate) slices.push({ origin: destination, destination: origin, departure_date: returnDate });
    const passengers = Array.from({ length: adults }, () => ({ type: "adult" }));
    const orReq = await fetch(`${BASE}/air/offer_requests?return_offers=true`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DUFFEL_KEY}`,
        "Duffel-Version": "v2",
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data: { slices, passengers, cabin_class: cabinClass } }),
    });
    const orData = await orReq.json();
    if (!orReq.ok) {
      return new Response(JSON.stringify({ error: "Duffel error", detail: orData }), {
        status: orReq.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const offers = (orData?.data?.offers || []).slice(0, 30).map((o: any) => ({
      id: o.id,
      total_amount: o.total_amount,
      total_currency: o.total_currency,
      owner: o.owner,
      slices: o.slices?.map((s: any) => ({
        origin: s.origin?.iata_code,
        destination: s.destination?.iata_code,
        duration: s.duration,
        segments: s.segments?.map((seg: any) => ({
          marketing_carrier: seg.marketing_carrier?.iata_code,
          marketing_carrier_name: seg.marketing_carrier?.name,
          flight_number: seg.marketing_carrier_flight_number,
          departing_at: seg.departing_at,
          arriving_at: seg.arriving_at,
          origin: seg.origin?.iata_code,
          destination: seg.destination?.iata_code,
        })),
      })),
    }));
    return new Response(JSON.stringify({ offers, request_id: orData?.data?.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
