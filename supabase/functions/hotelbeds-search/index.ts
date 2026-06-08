// Hotelbeds Bedbank availability search
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const API_KEY = Deno.env.get("HOTELBEDS_API_KEY")!;
const SECRET = Deno.env.get("HOTELBEDS_SECRET")!;
const BASE = "https://api.test.hotelbeds.com"; // test env

async function signature() {
  const ts = Math.floor(Date.now() / 1000).toString();
  const data = new TextEncoder().encode(API_KEY + SECRET + ts);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!API_KEY || !SECRET) {
      return new Response(JSON.stringify({ error: "Hotelbeds credentials missing" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const body = await req.json();
    const { checkIn, checkOut, destinationCode, adults = 2, children = 0, rooms = 1 } = body || {};
    if (!checkIn || !checkOut || !destinationCode) {
      return new Response(JSON.stringify({ error: "checkIn, checkOut, destinationCode required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const sig = await signature();
    const payload = {
      stay: { checkIn, checkOut },
      occupancies: [{ rooms, adults, children }],
      destination: { code: destinationCode },
    };
    const resp = await fetch(`${BASE}/hotel-api/1.0/hotels`, {
      method: "POST",
      headers: {
        "Api-key": API_KEY,
        "X-Signature": sig,
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) {
      return new Response(JSON.stringify({ error: "Hotelbeds error", detail: data }), {
        status: resp.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const hotels = (data?.hotels?.hotels || []).map((h: any) => ({
      code: h.code,
      name: h.name,
      categoryName: h.categoryName,
      destinationName: h.destinationName,
      zoneName: h.zoneName,
      latitude: h.latitude,
      longitude: h.longitude,
      minRate: h.minRate,
      maxRate: h.maxRate,
      currency: h.currency,
      rooms: (h.rooms || []).map((r: any) => ({
        code: r.code,
        name: r.name,
        rates: (r.rates || []).map((rt: any) => ({
          rateKey: rt.rateKey,
          net: rt.net,
          rateClass: rt.rateClass,
          boardName: rt.boardName,
          cancellationPolicies: rt.cancellationPolicies,
        })),
      })),
    }));
    return new Response(JSON.stringify({ hotels, total: data?.hotels?.total ?? hotels.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
