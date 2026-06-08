// Hotelbeds Bedbank cancellation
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
    const { bookingId } = await req.json();
    if (!bookingId) {
      return new Response(JSON.stringify({ error: "bookingId required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: booking } = await supabase
      .from("external_bookings")
      .select("*")
      .eq("id", bookingId)
      .eq("user_id", user.id)
      .single();
    if (!booking || booking.provider !== "hotelbeds" || !booking.provider_reference) {
      return new Response(JSON.stringify({ error: "Booking not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const sig = await signature();
    const resp = await fetch(`${BASE}/hotel-api/1.0/bookings/${booking.provider_reference}?cancellationFlag=CANCELLATION`, {
      method: "DELETE",
      headers: { "Api-key": API_KEY, "X-Signature": sig, "Accept": "application/json" },
    });
    const data = await resp.json();
    if (!resp.ok) {
      return new Response(JSON.stringify({ error: "Cancel failed", detail: data }), {
        status: resp.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    await admin.from("external_bookings").update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      payload: { ...(booking.payload || {}), cancellation: data },
    }).eq("id", booking.id);
    return new Response(JSON.stringify({ ok: true, detail: data }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
