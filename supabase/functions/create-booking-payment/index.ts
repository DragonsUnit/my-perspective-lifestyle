// Creates a Stripe Checkout session for an existing booking row.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { BOOKING_TARGETS, toMinorUnits } from "../_shared/bookingTargets.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    const table = String(body?.table ?? "");
    const bookingId = String(body?.bookingId ?? "");
    const target = BOOKING_TARGETS[table];
    if (!target) return json({ error: "Unsupported booking type" }, 400);
    if (!UUID_RE.test(bookingId)) return json({ error: "Invalid bookingId" }, 400);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: row, error } = await admin
      .from(target.table)
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();
    if (error) throw error;
    if (!row) return json({ error: "Booking not found" }, 404);

    // Ownership: the row must belong to the caller (or match their email for guest rows).
    const owner = (row as Record<string, unknown>)[target.ownerCol];
    const rowEmail = target.emailCol
      ? String((row as Record<string, unknown>)[target.emailCol] ?? "").toLowerCase()
      : null;
    const ownsIt = owner === user.id || (!owner && rowEmail && rowEmail === user.email?.toLowerCase());
    if (!ownsIt) return json({ error: "Forbidden" }, 403);

    if (String((row as Record<string, unknown>).payment_status ?? "") === "paid") {
      return json({ alreadyPaid: true });
    }

    const amount = Number((row as Record<string, unknown>)[target.amountCol] ?? 0);
    if (!(amount > 0)) return json({ error: "Booking has no payable amount" }, 400);
    const currency = String(
      (target.currencyCol ? (row as Record<string, unknown>)[target.currencyCol] : null) || "USD",
    ).toLowerCase();

    const label = target.labelCol
      ? String((row as Record<string, unknown>)[target.labelCol] ?? "Aero booking")
      : "Aero booking";

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const origin = req.headers.get("origin") ?? Deno.env.get("SUPABASE_URL")!;

    const customers = await stripe.customers.list({ email: user.email!, limit: 1 });
    const customerId = customers.data[0]?.id;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email!,
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: toMinorUnits(amount, currency),
            product_data: {
              name: `Aero booking · ${label}`,
              description: `Reservation ${bookingId.slice(0, 8).toUpperCase()}`,
            },
          },
        },
      ],
      metadata: { booking_table: table, booking_id: bookingId, user_id: user.id },
      success_url: `${origin}/payment/success?table=${table}&booking=${bookingId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/payment/cancelled?table=${table}&booking=${bookingId}`,
    });

    await admin
      .from(target.table)
      .update({ stripe_session_id: session.id })
      .eq("id", bookingId);

    return json({ url: session.url, sessionId: session.id });
  } catch (e) {
    console.error("create-booking-payment failed:", e);
    return json({ error: (e as Error).message }, 500);
  }
});
