// Hotelbeds Bedbank booking confirmation
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const API_KEY = Deno.env.get("HOTELBEDS_API_KEY")!;
const SECRET = Deno.env.get("HOTELBEDS_SECRET")!;
const BASE = "https://api.test.hotelbeds.com";

async function signature() {
  const ts = Math.floor(Date.now() / 1000).toString();
  const data = new TextEncoder().encode(API_KEY + SECRET + ts);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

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
    const { rateKey, holder, guests, checkIn, checkOut, currency, totalAmount } = await req.json();
    if (!rateKey || !holder?.name || !holder?.surname) {
      return new Response(JSON.stringify({ error: "rateKey and holder required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const sig = await signature();
    const payload = {
      holder: { name: holder.name, surname: holder.surname },
      rooms: [{ rateKey, paxes: guests || [{ roomId: 1, type: "AD", name: holder.name, surname: holder.surname }] }],
      clientReference: `LV-${user.id.slice(0, 8)}-${Date.now()}`,
    };
    const resp = await fetch(`${BASE}/hotel-api/1.0/bookings`, {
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
      return new Response(JSON.stringify({ error: "Booking failed", detail: data }), {
        status: resp.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const b = data?.booking;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: row, error } = await admin.from("external_bookings").insert({
      user_id: user.id,
      provider: "hotelbeds",
      booking_type: "hotel",
      provider_reference: b?.reference,
      provider_booking_id: String(b?.invoiceCompany?.code || b?.reference || ""),
      status: "confirmed",
      currency: b?.currency || currency || "USD",
      total_amount: b?.totalNet ?? totalAmount ?? 0,
      check_in: checkIn,
      check_out: checkOut,
      guest_name: `${holder.name} ${holder.surname}`,
      guest_email: user.email,
      payload: data,
      cancellation_policy: b?.hotel?.rooms?.[0]?.rates?.[0]?.cancellationPolicies ?? null,
    }).select().single();
    if (error) throw error;
    return new Response(JSON.stringify({ booking: row, providerBooking: b }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
