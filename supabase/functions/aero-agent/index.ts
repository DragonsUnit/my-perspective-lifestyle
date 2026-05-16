// Real tool-calling AI agent: live flight/hotel search via Duffel & Amadeus,
// confirmation emails via Resend, calendar events via Google Calendar.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const DUFFEL_API_KEY = Deno.env.get("DUFFEL_API_KEY");
const AMADEUS_CLIENT_ID = Deno.env.get("AMADEUS_CLIENT_ID");
const AMADEUS_CLIENT_SECRET = Deno.env.get("AMADEUS_CLIENT_SECRET");
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY_1");
const GOOGLE_CALENDAR_API_KEY = Deno.env.get("GOOGLE_CALENDAR_API_KEY");

// ---------- Amadeus token cache ----------
let amadeusToken: { token: string; exp: number } | null = null;
async function getAmadeusToken(): Promise<string> {
  if (amadeusToken && amadeusToken.exp > Date.now()) return amadeusToken.token;
  if (!AMADEUS_CLIENT_ID || !AMADEUS_CLIENT_SECRET)
    throw new Error("Amadeus credentials missing");
  const r = await fetch(
    "https://test.api.amadeus.com/v1/security/oauth2/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=client_credentials&client_id=${AMADEUS_CLIENT_ID}&client_secret=${AMADEUS_CLIENT_SECRET}`,
    },
  );
  const j = await r.json();
  if (!r.ok) throw new Error(`Amadeus auth: ${JSON.stringify(j)}`);
  amadeusToken = {
    token: j.access_token,
    exp: Date.now() + (j.expires_in - 60) * 1000,
  };
  return amadeusToken.token;
}

// ---------- Tool definitions ----------
const tools = [
  {
    type: "function",
    function: {
      name: "search_flights_duffel",
      description:
        "Search real flight offers via Duffel (production-grade airline inventory). Use IATA codes.",
      parameters: {
        type: "object",
        properties: {
          origin: { type: "string", description: "Origin IATA code, e.g. CMB" },
          destination: { type: "string", description: "Destination IATA, e.g. DXB" },
          departure_date: { type: "string", description: "YYYY-MM-DD" },
          return_date: { type: "string", description: "Optional YYYY-MM-DD for round trip" },
          passengers: { type: "number", description: "Adult passengers", default: 1 },
          cabin_class: { type: "string", enum: ["economy", "premium_economy", "business", "first"], default: "economy" },
        },
        required: ["origin", "destination", "departure_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_flights_amadeus",
      description: "Fallback: search flights via Amadeus self-service API.",
      parameters: {
        type: "object",
        properties: {
          origin: { type: "string" },
          destination: { type: "string" },
          departure_date: { type: "string" },
          return_date: { type: "string" },
          adults: { type: "number", default: 1 },
        },
        required: ["origin", "destination", "departure_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_hotels_amadeus",
      description: "Search real hotels in a city via Amadeus.",
      parameters: {
        type: "object",
        properties: {
          city_code: { type: "string", description: "IATA city code, e.g. DXB, PAR, LON" },
          check_in: { type: "string" },
          check_out: { type: "string" },
          adults: { type: "number", default: 1 },
        },
        required: ["city_code", "check_in", "check_out"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "send_confirmation_email",
      description:
        "Send a booking confirmation email to the user via Resend. Use after the user CONFIRMS a booking.",
      parameters: {
        type: "object",
        properties: {
          to: { type: "string", description: "Recipient email" },
          subject: { type: "string" },
          html: { type: "string", description: "HTML body" },
        },
        required: ["to", "subject", "html"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_calendar_event",
      description:
        "Add a trip event (flight, hotel check-in, activity) to the user's primary Google Calendar.",
      parameters: {
        type: "object",
        properties: {
          summary: { type: "string" },
          description: { type: "string" },
          location: { type: "string" },
          start_iso: { type: "string", description: "ISO 8601 start datetime" },
          end_iso: { type: "string", description: "ISO 8601 end datetime" },
          timezone: { type: "string", default: "UTC" },
        },
        required: ["summary", "start_iso", "end_iso"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "save_trip_plan",
      description: "Persist a finalized trip plan to the user's database.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          destination: { type: "string" },
          start_date: { type: "string" },
          end_date: { type: "string" },
          summary: { type: "string" },
        },
        required: ["title", "destination"],
      },
    },
  },
];

// Tools that have real-world side effects and REQUIRE explicit user approval
const DESTRUCTIVE_TOOLS = new Set([
  "send_confirmation_email",
  "add_calendar_event",
  "save_trip_plan",
]);

// ---------- Tool implementations ----------
async function executeTool(
  name: string,
  args: any,
  userId: string | null,
  supabase: any,
  approved: boolean,
): Promise<any> {
  if (DESTRUCTIVE_TOOLS.has(name) && !approved) {
    return {
      requires_confirmation: true,
      tool: name,
      preview: args,
      message:
        "Awaiting explicit user approval before executing this side-effecting action.",
    };
  }
  try {
    switch (name) {
      case "search_flights_duffel": {
        if (!DUFFEL_API_KEY) return { error: "Duffel not configured" };
        const slices: any[] = [
          { origin: args.origin, destination: args.destination, departure_date: args.departure_date },
        ];
        if (args.return_date)
          slices.push({ origin: args.destination, destination: args.origin, departure_date: args.return_date });

        const orReq = await fetch("https://api.duffel.com/air/offer_requests?return_offers=true", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${DUFFEL_API_KEY}`,
            "Content-Type": "application/json",
            "Duffel-Version": "v2",
            Accept: "application/json",
          },
          body: JSON.stringify({
            data: {
              slices,
              passengers: Array.from({ length: args.passengers ?? 1 }, () => ({ type: "adult" })),
              cabin_class: args.cabin_class ?? "economy",
            },
          }),
        });
        const j = await orReq.json();
        if (!orReq.ok) return { error: "Duffel error", detail: j };
        const offers = (j.data?.offers ?? []).slice(0, 5).map((o: any) => ({
          id: o.id,
          total_amount: o.total_amount,
          total_currency: o.total_currency,
          owner: o.owner?.name,
          slices: o.slices?.map((s: any) => ({
            origin: s.origin?.iata_code,
            destination: s.destination?.iata_code,
            duration: s.duration,
            segments: s.segments?.map((seg: any) => ({
              flight: `${seg.marketing_carrier?.iata_code}${seg.marketing_carrier_flight_number}`,
              depart: seg.departing_at,
              arrive: seg.arriving_at,
            })),
          })),
        }));
        return { offers, count: offers.length, source: "duffel" };
      }

      case "search_flights_amadeus": {
        const tok = await getAmadeusToken();
        const params = new URLSearchParams({
          originLocationCode: args.origin,
          destinationLocationCode: args.destination,
          departureDate: args.departure_date,
          adults: String(args.adults ?? 1),
          max: "5",
          currencyCode: "USD",
        });
        if (args.return_date) params.set("returnDate", args.return_date);
        const r = await fetch(
          `https://test.api.amadeus.com/v2/shopping/flight-offers?${params}`,
          { headers: { Authorization: `Bearer ${tok}` } },
        );
        const j = await r.json();
        if (!r.ok) return { error: "Amadeus error", detail: j };
        return {
          offers: (j.data ?? []).map((o: any) => ({
            id: o.id,
            price: o.price?.grandTotal,
            currency: o.price?.currency,
            itineraries: o.itineraries?.map((it: any) => ({
              duration: it.duration,
              segments: it.segments?.map((s: any) => ({
                flight: `${s.carrierCode}${s.number}`,
                from: s.departure?.iataCode,
                to: s.arrival?.iataCode,
                depart: s.departure?.at,
                arrive: s.arrival?.at,
              })),
            })),
          })),
          source: "amadeus",
        };
      }

      case "search_hotels_amadeus": {
        const tok = await getAmadeusToken();
        // 1) get hotel list by city
        const listRes = await fetch(
          `https://test.api.amadeus.com/v1/reference-data/locations/hotels/by-city?cityCode=${args.city_code}`,
          { headers: { Authorization: `Bearer ${tok}` } },
        );
        const listJ = await listRes.json();
        if (!listRes.ok) return { error: "Amadeus hotel list", detail: listJ };
        const hotelIds = (listJ.data ?? []).slice(0, 20).map((h: any) => h.hotelId).join(",");
        if (!hotelIds) return { hotels: [], source: "amadeus" };

        // 2) get offers
        const offRes = await fetch(
          `https://test.api.amadeus.com/v3/shopping/hotel-offers?hotelIds=${hotelIds}&checkInDate=${args.check_in}&checkOutDate=${args.check_out}&adults=${args.adults ?? 1}`,
          { headers: { Authorization: `Bearer ${tok}` } },
        );
        const offJ = await offRes.json();
        return {
          hotels: (offJ.data ?? []).slice(0, 5).map((h: any) => ({
            name: h.hotel?.name,
            hotelId: h.hotel?.hotelId,
            cityCode: h.hotel?.cityCode,
            price: h.offers?.[0]?.price?.total,
            currency: h.offers?.[0]?.price?.currency,
            room: h.offers?.[0]?.room?.description?.text,
          })),
          source: "amadeus",
        };
      }

      case "send_confirmation_email": {
        if (!RESEND_API_KEY) return { error: "Resend not configured" };
        const r = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "X-Connection-Api-Key": RESEND_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "AeroTravels <onboarding@resend.dev>",
            to: [args.to],
            subject: args.subject,
            html: args.html,
          }),
        });
        const j = await r.json();
        return r.ok ? { sent: true, id: j.id } : { error: "Resend failed", detail: j };
      }

      case "add_calendar_event": {
        if (!GOOGLE_CALENDAR_API_KEY) return { error: "Google Calendar not configured" };
        const r = await fetch(
          "https://connector-gateway.lovable.dev/google_calendar/calendar/v3/calendars/primary/events",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "X-Connection-Api-Key": GOOGLE_CALENDAR_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              summary: args.summary,
              description: args.description,
              location: args.location,
              start: { dateTime: args.start_iso, timeZone: args.timezone ?? "UTC" },
              end: { dateTime: args.end_iso, timeZone: args.timezone ?? "UTC" },
            }),
          },
        );
        const j = await r.json();
        return r.ok ? { created: true, eventId: j.id, htmlLink: j.htmlLink } : { error: "Calendar failed", detail: j };
      }

      case "save_trip_plan": {
        if (!userId) return { error: "Not authenticated" };
        const { data, error } = await supabase
          .from("trip_plans")
          .insert({
            user_id: userId,
            title: args.title,
            destination: args.destination,
            start_date: args.start_date,
            end_date: args.end_date,
            summary: args.summary,
          })
          .select()
          .single();
        return error ? { error: error.message } : { saved: true, id: data.id };
      }

      default:
        return { error: `Unknown tool ${name}` };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

// ---------- Agent loop ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id ?? null;
    const userEmail = user?.email ?? null;

    const { messages, approve } = await req.json();
    const approved = approve === true;

    const systemPrompt = `You are Aero, a real autonomous travel agent that DOES things, not just talks.

You have live tools: real flight search (Duffel + Amadeus), real hotel search (Amadeus), real email sending (Resend), real Google Calendar event creation.

CRITICAL CONFIRMATION FLOW (never skip this):
- Search tools (flights/hotels) may be called freely.
- Side-effecting tools — send_confirmation_email, add_calendar_event, save_trip_plan — REQUIRE the user's explicit approval for the EXACT selection.
- Before any side-effecting tool, you MUST first reply with a clear "Confirmation required" summary showing:
    • the exact flight (carrier, flight number, times, price) and/or hotel (name, room, price, dates)
    • exactly what will happen on approval (email to ${userEmail ?? "the user"}, calendar events, saved plan)
    • end with: "Reply **confirm** to proceed, or tell me what to change."
- Do NOT call send_confirmation_email, add_calendar_event, or save_trip_plan in the same turn as the search. Wait for the user's "confirm" reply.
- If you do call a side-effecting tool without approval, it will return requires_confirmation and NOT execute — treat that as a signal to stop and ask the user.
- ${approved ? "The user has just approved the previous proposal. You may now execute the side-effecting tools for that exact selection." : "The user has NOT approved any side-effecting action yet."}

Other principles:
1. For searches, make reasonable assumptions (1 adult, economy, today+7 if no date given) and mention them.
2. Prefer Duffel for flights; fall back to Amadeus on error/empty.
3. Only report data tools actually returned. Never invent prices/times.
4. Be concise. Use markdown. Format prices clearly.
5. User email on file: ${userEmail ?? "unknown"}.
6. Today's date: ${new Date().toISOString().split("T")[0]}`;

    let convo = [{ role: "system", content: systemPrompt }, ...(messages ?? [])];
    const allToolCalls: any[] = [];
    let pendingConfirmation = false;

    for (let round = 0; round < 6; round++) {
      const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: convo,
          tools,
          stream: false,
        }),
      });

      if (!r.ok) {
        if (r.status === 429)
          return new Response(JSON.stringify({ error: "Rate limited, try again." }), {
            status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        if (r.status === 402)
          return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
            status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        const t = await r.text();
        return new Response(JSON.stringify({ error: "AI gateway", detail: t }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const j = await r.json();
      const choice = j.choices?.[0];
      if (!choice) break;
      const msg = choice.message;

      if (!msg.tool_calls || msg.tool_calls.length === 0) {
        return new Response(
          JSON.stringify({
            message: msg.content,
            toolCalls: allToolCalls,
            pendingConfirmation,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      convo.push(msg);
      for (const tc of msg.tool_calls) {
        const args = typeof tc.function.arguments === "string"
          ? JSON.parse(tc.function.arguments) : tc.function.arguments;
        const result = await executeTool(tc.function.name, args, userId, supabase, approved);
        if (result?.requires_confirmation) pendingConfirmation = true;
        allToolCalls.push({ tool: tc.function.name, args, result });
        convo.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(result).slice(0, 8000),
        });
      }
    }

    return new Response(
      JSON.stringify({
        message: "I've completed the steps I could.",
        toolCalls: allToolCalls,
        pendingConfirmation,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("aero-agent error", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
