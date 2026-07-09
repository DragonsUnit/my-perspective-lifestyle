// Sends a polished booking confirmation email (via Resend gateway) and optional SMS (via Twilio gateway).
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY_1") ?? Deno.env.get("RESEND_API_KEY");
const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");
const TWILIO_FROM = Deno.env.get("TWILIO_FROM_NUMBER");

interface Payload {
  email: string;
  phone?: string | null;
  customerName?: string | null;
  destinationName: string;
  travelDate: string;
  returnDate: string;
  adults: number;
  children: number;
  extras: string[];
  totalPrice: number;
  currency?: string;
  bookingId: string;
  cancellationPolicy?: {
    free_until_hours?: number;
    partial_refund_until_hours?: number;
    partial_refund_percent?: number;
    non_refundable_after_hours?: number;
  } | null;
}

function fmtMoney(amount: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount >= 100 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function policyLines(p: Payload["cancellationPolicy"], checkIn: string) {
  if (!p) {
    return `<li>Free cancellation up to 48h before check-in</li><li>50% refund within 24h</li><li>Non-refundable after that</li>`;
  }
  const inDate = new Date(checkIn);
  const at = (h?: number) => (h == null ? null : new Date(inDate.getTime() - h * 3600_000).toLocaleDateString("en-US", { month: "short", day: "numeric" }));
  const free = at(p.free_until_hours);
  const partial = at(p.partial_refund_until_hours);
  const none = at(p.non_refundable_after_hours);
  return `
    <li>✅ <b>Free cancellation</b> until ${free ?? `${p.free_until_hours ?? 48}h before check-in`}</li>
    ${p.partial_refund_percent ? `<li>⚠️ <b>${p.partial_refund_percent}% refund</b> until ${partial ?? `${p.partial_refund_until_hours ?? 24}h before`}</li>` : ""}
    <li>❌ <b>Non-refundable</b> after ${none ?? "that"}</li>
  `;
}

async function sendEmail(p: Payload) {
  if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY missing");
  const ref = p.bookingId.slice(0, 8).toUpperCase();
  const total = fmtMoney(p.totalPrice, p.currency || "USD");
  const extrasHtml = p.extras.length
    ? p.extras.map((e) => `<div style="padding:4px 0;color:#334155;">• ${e}</div>`).join("")
    : `<div style="color:#94a3b8;">No add-ons</div>`;

  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f4f6fb;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1e293b;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(15,23,42,.08);margin-top:24px;margin-bottom:24px;">
    <div style="background:linear-gradient(135deg,#0f766e,#f97316);color:#fff;padding:36px 32px;text-align:center;">
      <div style="font-size:14px;letter-spacing:3px;opacity:.85;">BOOKING CONFIRMED</div>
      <h1 style="margin:8px 0 6px;font-size:28px;">You're going to ${p.destinationName}! ✈️</h1>
      <div style="font-family:ui-monospace,Menlo,monospace;opacity:.9;">Ref #${ref}</div>
    </div>
    <div style="padding:28px 32px;">
      <p style="margin-top:0;">Hi ${p.customerName || "traveler"}, your trip is locked in.</p>
      <div style="background:#f8fafc;border-radius:14px;padding:20px;margin:16px 0;">
        <table style="width:100%;font-size:14px;">
          <tr><td style="color:#64748b;padding:6px 0;">Destination</td><td style="text-align:right;font-weight:600;">${p.destinationName}</td></tr>
          <tr><td style="color:#64748b;padding:6px 0;">Check-in</td><td style="text-align:right;font-weight:600;">${p.travelDate}</td></tr>
          <tr><td style="color:#64748b;padding:6px 0;">Check-out</td><td style="text-align:right;font-weight:600;">${p.returnDate}</td></tr>
          <tr><td style="color:#64748b;padding:6px 0;">Travelers</td><td style="text-align:right;font-weight:600;">${p.adults} adult${p.adults > 1 ? "s" : ""}${p.children ? `, ${p.children} child${p.children > 1 ? "ren" : ""}` : ""}</td></tr>
        </table>
        <div style="border-top:1px solid #e2e8f0;margin:12px 0;padding-top:12px;">
          <div style="color:#64748b;font-size:13px;margin-bottom:6px;">Add-ons</div>
          ${extrasHtml}
        </div>
      </div>

      <div style="background:linear-gradient(135deg,#0f766e,#f97316);color:#fff;padding:18px 22px;border-radius:14px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:15px;opacity:.9;">Total paid</span>
        <span style="font-size:26px;font-weight:800;">${total}</span>
      </div>

      <h3 style="margin:24px 0 8px;font-size:15px;">Cancellation policy</h3>
      <ul style="padding-left:18px;line-height:1.7;color:#334155;font-size:14px;margin:0;">
        ${policyLines(p.cancellationPolicy, p.travelDate)}
      </ul>

      <div style="margin-top:26px;text-align:center;">
        <a href="${Deno.env.get("PUBLIC_APP_URL") ?? "https://app.aero.travel"}/booking/${p.bookingId}"
           style="display:inline-block;background:#0f766e;color:#fff;padding:12px 26px;border-radius:999px;text-decoration:none;font-weight:600;">
          View booking
        </a>
      </div>
    </div>
    <div style="text-align:center;padding:20px;color:#94a3b8;font-size:12px;">© Aero Travel · Questions? support@aero.travel</div>
  </div></body></html>`;

  const useGateway = !!LOVABLE_API_KEY && !!Deno.env.get("RESEND_API_KEY_1");
  const url = useGateway ? "https://connector-gateway.lovable.dev/resend/emails" : "https://api.resend.com/emails";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (useGateway) {
    headers["Authorization"] = `Bearer ${LOVABLE_API_KEY}`;
    headers["X-Connection-Api-Key"] = Deno.env.get("RESEND_API_KEY_1")!;
  } else {
    headers["Authorization"] = `Bearer ${RESEND_API_KEY}`;
  }

  const resp = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      from: "Aero Travel <onboarding@resend.dev>",
      to: [p.email],
      subject: `✈️ Booking confirmed — ${p.destinationName} · ${total}`,
      html,
    }),
  });
  const body = await resp.text();
  if (!resp.ok) console.error("Resend error", resp.status, body);
  return { ok: resp.ok, status: resp.status, body };
}

async function sendSms(p: Payload) {
  if (!p.phone || !LOVABLE_API_KEY || !TWILIO_API_KEY || !TWILIO_FROM) {
    return { skipped: true, reason: "Twilio not configured or no phone" };
  }
  const ref = p.bookingId.slice(0, 8).toUpperCase();
  const total = fmtMoney(p.totalPrice, p.currency || "USD");
  const body = `Aero: Booking confirmed for ${p.destinationName} ${p.travelDate} → ${p.returnDate}. Total ${total}. Ref #${ref}. Free cancel until ${(p.cancellationPolicy?.free_until_hours ?? 48)}h before check-in.`;
  const resp = await fetch("https://connector-gateway.lovable.dev/twilio/Messages.json", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${LOVABLE_API_KEY}`,
      "X-Connection-Api-Key": TWILIO_API_KEY,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ To: p.phone, From: TWILIO_FROM, Body: body }),
  });
  const text = await resp.text();
  if (!resp.ok) console.error("Twilio error", resp.status, text);
  return { ok: resp.ok, status: resp.status };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const payload = (await req.json()) as Payload;
    if (!payload?.email || !payload?.bookingId) {
      return new Response(JSON.stringify({ error: "email and bookingId required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const [email, sms] = await Promise.all([sendEmail(payload), sendSms(payload)]);
    return new Response(JSON.stringify({ success: true, email, sms }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("send-booking-confirmation", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
