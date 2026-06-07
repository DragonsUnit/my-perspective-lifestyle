// Submit a verified hotel review. Requires:
//  - authenticated user
//  - a completed/confirmed/checked_out booking by this user at this hotel
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Unauthorized" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );

    const { data: userRes } = await supabase.auth.getUser();
    const user = userRes?.user;
    if (!user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json();
    const hotel_id = String(body.hotel_id || "");
    const overall = Number(body.overall_rating);
    const title = String(body.title || "").slice(0, 120);
    const content = String(body.content || "").slice(0, 4000);

    if (!hotel_id || !overall || overall < 1 || overall > 10) {
      return json({ error: "Invalid input" }, 400);
    }

    // Verify booking exists
    const { data: booking } = await supabase
      .from("hotel_bookings")
      .select("id, check_out_date, status")
      .eq("user_id", user.id)
      .eq("hotel_id", hotel_id)
      .in("status", ["completed", "checked_out", "confirmed"])
      .order("check_out_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!booking) {
      return json({ error: "You can only review hotels where you've completed a stay." }, 403);
    }

    const ratings = {
      cleanliness_rating: clamp(body.cleanliness_rating),
      comfort_rating:     clamp(body.comfort_rating),
      location_rating:    clamp(body.location_rating),
      facilities_rating:  clamp(body.facilities_rating),
      staff_rating:       clamp(body.staff_rating),
      value_rating:       clamp(body.value_rating),
    };

    // Pull guest name from profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .maybeSingle();

    const { data: inserted, error } = await supabase
      .from("hotel_reviews")
      .insert({
        hotel_id,
        booking_id: booking.id,
        user_id: user.id,
        guest_name: profile?.full_name || user.email?.split("@")[0] || "Guest",
        overall_rating: overall,
        title,
        positive_comment: content,
        is_verified: true,
        ...ratings,
      })
      .select()
      .single();

    if (error) return json({ error: error.message }, 400);
    return json({ review: inserted });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "unknown" }, 500);
  }
});

function clamp(n: unknown): number | null {
  const v = Number(n);
  if (!Number.isFinite(v)) return null;
  return Math.max(1, Math.min(10, Math.round(v)));
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
