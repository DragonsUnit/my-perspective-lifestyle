// Duffel flight booking (order creation)
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const DUFFEL_KEY = Deno.env.get("DUFFEL_API_KEY")!;
const BASE = "https://api.duffel.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { offerId, passengers, payment } = await req.json();
    if (!offerId || !passengers?.length) {
      return new Response(JSON.stringify({ error: "offerId and passengers required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const resp = await fetch(`${BASE}/air/orders`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DUFFEL_KEY}`,
        "Duffel-Version": "v2",
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: {
          type: "instant",
          selected_offers: [offerId],
          passengers,
          payments: payment ? [payment] : [{ type: "balance", currency: "USD", amount: "0.00" }],
        },
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      return new Response(JSON.stringify({ error: "Order failed", detail: data }), {
        status: resp.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const order = data?.data;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: row, error } = await admin.from("external_bookings").insert({
      user_id: user.id,
      provider: "duffel",
      booking_type: "flight",
      provider_reference: order?.booking_reference,
      provider_booking_id: order?.id,
      status: "confirmed",
      currency: order?.total_currency || "USD",
      total_amount: Number(order?.total_amount || 0),
      travel_date: order?.slices?.[0]?.segments?.[0]?.departing_at?.slice(0, 10),
      guest_name: passengers?.[0] ? `${passengers[0].given_name} ${passengers[0].family_name}` : null,
      guest_email: user.email,
      payload: data,
    }).select().single();
    if (error) throw error;
    return new Response(JSON.stringify({ booking: row, order }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
