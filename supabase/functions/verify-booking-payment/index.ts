// Verifies a Stripe Checkout session and marks the booking paid.
// Also opens a support ticket automatically when a payment fails.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { BOOKING_TARGETS } from "../_shared/bookingTargets.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return json({ error: "Payments are not configured" }, 500);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const anon = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: userData } = await anon.auth.getUser(authHeader.replace("Bearer ", ""));
    const user = userData?.user;
    if (!user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const sessionId = String(body?.sessionId ?? "");
    if (!sessionId.startsWith("cs_")) return json({ error: "Invalid sessionId" }, 400);

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    const table = String(session.metadata?.booking_table ?? "");
    const bookingId = String(session.metadata?.booking_id ?? "");
    const target = BOOKING_TARGETS[table];
    if (!target || !bookingId) return json({ error: "Session is not linked to a booking" }, 400);
    if (session.metadata?.user_id !== user.id) return json({ error: "Forbidden" }, 403);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const paid = session.payment_status === "paid";
    const paymentIntentId = typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

    if (paid) {
      const patch: Record<string, unknown> = {
        payment_status: "paid",
        payment_intent_id: paymentIntentId,
      };
      if (target.statusCol && target.paidStatus) patch[target.statusCol] = target.paidStatus;
      if (table === "hotel_bookings") patch.paid_at = new Date().toISOString();
      const { error } = await admin.from(target.table).update(patch).eq("id", bookingId);
      if (error) throw error;
    } else if (session.status === "expired" || session.payment_status === "unpaid") {
      // Failed / abandoned payment → leave a trail for support.
      await admin.from("support_tickets").insert({
        user_id: user.id,
        email: user.email,
        subject: "Payment did not complete",
        body: `Checkout session ${sessionId} for ${table} ${bookingId} finished as ${session.payment_status}.`,
        category: "payment",
        severity: session.status === "expired" ? "normal" : "high",
        booking_table: table,
        booking_id: bookingId,
        metadata: { session_id: sessionId, payment_status: session.payment_status },
      });
    }

    return json({
      paid,
      status: session.payment_status,
      amount_total: session.amount_total,
      currency: session.currency,
      table,
      bookingId,
    });
  } catch (e) {
    console.error("verify-booking-payment failed:", e);
    return json({ error: (e as Error).message }, 500);
  }
});
