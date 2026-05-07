// Cancellation Assistant — computes penalty, processes cancellation, suggests alternatives
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { action, bookingType, bookingId, bookingReference, totalAmount, travelDate, reason, requestId } = await req.json();

    if (action === "preview") {
      // Compute penalty based on time-to-trip
      const days = travelDate ? Math.max(0, Math.ceil((new Date(travelDate).getTime() - Date.now()) / 86400000)) : 14;
      let pct = 0;
      if (days < 1) pct = 1;
      else if (days < 3) pct = 0.5;
      else if (days < 7) pct = 0.25;
      else pct = 0;
      const total = Number(totalAmount ?? 0);
      const penalty = Math.round(total * pct * 100) / 100;
      const refund = Math.round((total - penalty) * 100) / 100;

      // Ask AI for short, friendly alternatives
      const altResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: "Suggest 3 concise alternatives to a cancellation (reschedule, downgrade, partial refund credit). JSON array of {title, reason}. Keep under 12 words each." },
            { role: "user", content: `Booking: ${bookingType} ${bookingReference ?? ""}, $${total}, in ${days} days. Reason: ${reason ?? "n/a"}` },
          ],
          tools: [{ type: "function", function: { name: "suggest", parameters: { type: "object", properties: { alternatives: { type: "array", items: { type: "object", properties: { title: { type: "string" }, reason: { type: "string" } }, required: ["title","reason"], additionalProperties: false } } }, required: ["alternatives"], additionalProperties: false } } }],
          tool_choice: { type: "function", function: { name: "suggest" } },
        }),
      });
      let alternatives: any[] = [];
      if (altResp.ok) {
        const j = await altResp.json();
        try { alternatives = JSON.parse(j.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments ?? "{}").alternatives ?? []; } catch {}
      }

      return new Response(JSON.stringify({
        penalty_amount: penalty,
        refund_amount: refund,
        penalty_pct: pct,
        days_until: days,
        alternatives,
        policy: pct === 0 ? "Free cancellation" : pct === 1 ? "Non-refundable window" : `${Math.round(pct * 100)}% penalty`,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "confirm") {
      // Insert and mark refunded immediately (mock processing)
      const { data, error } = await supabase.from("cancellation_requests").insert({
        user_id: user.id,
        booking_type: bookingType,
        booking_id: bookingId ?? null,
        booking_reference: bookingReference ?? null,
        reason: reason ?? null,
        penalty_amount: Number(totalAmount ?? 0) * 0.1, // simplified for confirm; UI passes computed
        refund_amount: Number(totalAmount ?? 0) * 0.9,
        currency: "USD",
        status: "processing",
      }).select().single();
      if (error) throw error;

      // Simulate near-instant resolve
      await supabase.from("cancellation_requests").update({ status: "refunded", resolved_at: new Date().toISOString() }).eq("id", data.id);

      return new Response(JSON.stringify({ ok: true, request: { ...data, status: "refunded" } }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("aero-cancellation", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
