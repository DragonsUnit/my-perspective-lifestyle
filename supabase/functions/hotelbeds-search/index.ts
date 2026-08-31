// Hotelbeds Bedbank: availability search, destination lookup, hotel content, rate check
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

async function hb(path: string, init?: RequestInit) {
  const sig = await signature();
  const resp = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Api-key": API_KEY,
      "X-Signature": sig,
      "Accept": "application/json",
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Popular destination shortcuts so free-text search resolves instantly
const DESTINATION_ALIASES: Record<string, string> = {
  barcelona: "BCN", madrid: "MAD", paris: "PAR", london: "LON", "new york": "NYC",
  dubai: "DXB", rome: "ROM", milan: "MIL", lisbon: "LIS", amsterdam: "AMS",
  bangkok: "BKK", singapore: "SIN", tokyo: "TYO", istanbul: "IST", athens: "ATH",
  colombo: "CMB", galle: "GAL", kandy: "KDY", "kuala lumpur": "KUL", bali: "DPS",
  goa: "GOI", mumbai: "BOM", delhi: "DEL", maldives: "MLE", berlin: "BER",
  vienna: "VIE", prague: "PRG", venice: "VCE", nice: "NCE", "los angeles": "LAX",
  miami: "MIA", "hong kong": "HKG", sydney: "SYD", cairo: "CAI", marrakech: "RAK",
};

let destinationCache: Array<{ code: string; name: string; countryCode: string }> | null = null;

async function loadDestinations() {
  if (destinationCache) return destinationCache;
  const { ok, data } = await hb("/hotel-content-api/1.0/locations/destinations?fields=all&language=ENG&from=1&to=1000");
  if (!ok) return [];
  destinationCache = (data?.destinations || []).map((d: any) => ({
    code: d.code,
    name: d.name?.content || d.name || "",
    countryCode: d.countryCode,
  }));
  return destinationCache!;
}

async function resolveDestination(query: string): Promise<string | null> {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  if (/^[A-Za-z]{3}$/.test(q)) return q.toUpperCase();
  if (DESTINATION_ALIASES[q]) return DESTINATION_ALIASES[q];
  const list = await loadDestinations();
  const exact = list.find((d) => d.name.toLowerCase() === q);
  if (exact) return exact.code;
  const partial = list.find((d) => d.name.toLowerCase().includes(q));
  return partial?.code ?? null;
}

function mapHotel(h: any) {
  const rooms = (h.rooms || []).map((r: any) => ({
    code: r.code,
    name: r.name,
    rates: (r.rates || []).map((rt: any) => ({
      rateKey: rt.rateKey,
      net: Number(rt.net),
      sellingRate: rt.sellingRate ? Number(rt.sellingRate) : undefined,
      rateClass: rt.rateClass,
      rateType: rt.rateType,
      boardName: rt.boardName,
      adults: rt.adults,
      children: rt.children,
      rooms: rt.rooms,
      allotment: rt.allotment,
      packaging: rt.packaging,
      cancellationPolicies: rt.cancellationPolicies,
      offers: rt.offers,
    })),
  }));
  return {
    code: h.code,
    name: h.name,
    categoryName: h.categoryName,
    categoryCode: h.categoryCode,
    destinationName: h.destinationName,
    destinationCode: h.destinationCode,
    zoneName: h.zoneName,
    latitude: h.latitude,
    longitude: h.longitude,
    minRate: h.minRate ? Number(h.minRate) : undefined,
    maxRate: h.maxRate ? Number(h.maxRate) : undefined,
    currency: h.currency,
    rooms,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!API_KEY || !SECRET) return json({ error: "Hotelbeds credentials missing" }, 500);

    const body = await req.json().catch(() => ({}));
    const action = body?.action ?? "search";

    // Resolve a free-text city/destination to a Hotelbeds destination code
    if (action === "destinations") {
      const code = await resolveDestination(String(body?.query || ""));
      return json({ code });
    }

    // Static content (images, description, address, amenities) for hotel codes
    if (action === "content") {
      const codes: (string | number)[] = body?.codes || (body?.code ? [body.code] : []);
      if (!codes.length) return json({ error: "codes required" }, 400);
      const params = new URLSearchParams({
        fields: "all",
        language: "ENG",
        from: "1",
        to: String(Math.max(codes.length, 1)),
        codes: codes.join(","),
      });
      const { ok, status, data } = await hb(`/hotel-content-api/1.0/hotels?${params}`);
      if (!ok) return json({ error: "Hotelbeds content error", detail: data }, status);
      const hotels = (data?.hotels || []).map((h: any) => ({
        code: h.code,
        name: h.name?.content || h.name,
        description: h.description?.content || null,
        address: h.address?.content || null,
        city: h.city?.content || null,
        countryCode: h.countryCode,
        categoryName: h.category?.description?.content || null,
        stars: Number(String(h.categoryCode || "").match(/\d/)?.[0] || 0),
        latitude: h.coordinates?.latitude,
        longitude: h.coordinates?.longitude,
        images: (h.images || [])
          .filter((i: any) => !i.type?.code || i.type.code === "GEN" || i.type.code === "HAB")
          .slice(0, 12)
          .map((i: any) => `https://photos.hotelbeds.com/giata/${i.path}`),
        amenities: (h.facilities || [])
          .map((f: any) => f.description?.content)
          .filter(Boolean)
          .slice(0, 24),
      }));
      return json({ hotels });
    }

    // Re-price a rate immediately before booking
    if (action === "checkrate") {
      const rateKey = body?.rateKey;
      if (!rateKey) return json({ error: "rateKey required" }, 400);
      const { ok, status, data } = await hb("/hotel-api/1.0/checkrates", {
        method: "POST",
        body: JSON.stringify({ rooms: [{ rateKey }] }),
      });
      if (!ok) return json({ error: "Rate no longer available", detail: data }, status);
      const rate = data?.hotel?.rooms?.[0]?.rates?.[0];
      return json({
        hotel: data?.hotel ? mapHotel(data.hotel) : null,
        rate: rate
          ? {
              rateKey: rate.rateKey,
              net: Number(rate.net),
              sellingRate: rate.sellingRate ? Number(rate.sellingRate) : undefined,
              boardName: rate.boardName,
              cancellationPolicies: rate.cancellationPolicies,
              rateComments: rate.rateComments,
            }
          : null,
        currency: data?.hotel?.currency,
        totalNet: data?.hotel?.totalNet ? Number(data.hotel.totalNet) : undefined,
      });
    }

    // Availability search
    const {
      checkIn, checkOut, destinationCode, destinationQuery,
      adults = 2, children = 0, rooms = 1, hotelCodes,
      minRate, maxRate, limit = 40,
    } = body || {};

    if (!checkIn || !checkOut) return json({ error: "checkIn and checkOut required" }, 400);

    let code = destinationCode ? String(destinationCode).toUpperCase() : null;
    if (!code && destinationQuery) code = await resolveDestination(String(destinationQuery));
    if (!code && !hotelCodes?.length) {
      return json({ error: "destinationCode, destinationQuery or hotelCodes required" }, 400);
    }

    const payload: Record<string, unknown> = {
      stay: { checkIn, checkOut },
      occupancies: [{ rooms, adults, children }],
    };
    if (hotelCodes?.length) payload.hotels = { hotel: hotelCodes };
    else payload.destination = { code };
    if (minRate || maxRate) {
      payload.filter = {
        ...(minRate ? { minRate } : {}),
        ...(maxRate ? { maxRate } : {}),
      };
    }

    const { ok, status, data } = await hb("/hotel-api/1.0/hotels", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!ok) return json({ error: "Hotelbeds error", detail: data }, status);

    const hotels = (data?.hotels?.hotels || []).slice(0, limit).map(mapHotel);

    // Enrich with images/description from the content API (best effort)
    if (hotels.length) {
      try {
        const codes = hotels.map((h: any) => h.code);
        const params = new URLSearchParams({
          fields: "all", language: "ENG", from: "1", to: String(codes.length), codes: codes.join(","),
        });
        const content = await hb(`/hotel-content-api/1.0/hotels?${params}`);
        if (content.ok) {
          const byCode = new Map<number, any>();
          for (const c of content.data?.hotels || []) byCode.set(c.code, c);
          for (const h of hotels) {
            const c = byCode.get(h.code);
            if (!c) continue;
            h.description = c.description?.content || null;
            h.address = c.address?.content || null;
            h.city = c.city?.content || null;
            h.stars = Number(String(c.categoryCode || "").match(/\d/)?.[0] || 0);
            h.images = (c.images || []).slice(0, 8).map((i: any) => `https://photos.hotelbeds.com/giata/${i.path}`);
            h.amenities = (c.facilities || []).map((f: any) => f.description?.content).filter(Boolean).slice(0, 12);
          }
        }
      } catch (_) { /* content enrichment is optional */ }
    }

    return json({
      hotels,
      destinationCode: code,
      total: data?.hotels?.total ?? hotels.length,
      checkIn, checkOut, adults, children, rooms,
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
