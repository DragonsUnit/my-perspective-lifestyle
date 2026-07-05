// Daily snapshot of hotel room prices → hotel_price_history.
// Intended to run on a schedule (pg_cron or external cron hitting this endpoint).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: rooms, error } = await admin
      .from("hotel_rooms")
      .select("id, hotel_id, base_price_per_night, currency")
      .eq("is_active", true);
    if (error) throw error;

    const today = new Date().toISOString().slice(0, 10);
    const rows = (rooms || [])
      .filter((r) => r.base_price_per_night != null)
      .map((r) => ({
        hotel_id: r.hotel_id,
        room_id: r.id,
        price: r.base_price_per_night,
        currency: r.currency || "USD",
        snapshot_date: today,
      }));

    let inserted = 0;
    if (rows.length) {
      // Chunk to avoid payload limits
      for (let i = 0; i < rows.length; i += 500) {
        const chunk = rows.slice(i, i + 500);
        const { error: insErr } = await admin.from("hotel_price_history").insert(chunk);
        if (!insErr) inserted += chunk.length;
      }
    }

    return new Response(JSON.stringify({ inserted, date: today }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
