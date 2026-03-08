import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !userData.user) throw new Error("Unauthorized");

    const { businessId, latitude, longitude, radiusKm } = await req.json();
    const radius = radiusKm || 5;

    // Fetch recent mood checkins (last 4 hours) - anonymized aggregate
    const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
    
    const { data: checkins, error: checkErr } = await supabase
      .from("mood_checkins")
      .select("mood, energy_level, created_at")
      .gte("created_at", fourHoursAgo);

    if (checkErr) throw new Error(`Failed to fetch checkins: ${checkErr.message}`);

    // Aggregate mood distribution
    const moodCounts: Record<string, number> = {};
    let totalEnergy = 0;
    const total = checkins?.length || 0;

    (checkins || []).forEach((c: any) => {
      moodCounts[c.mood] = (moodCounts[c.mood] || 0) + 1;
      totalEnergy += c.energy_level || 5;
    });

    const avgEnergy = total > 0 ? Math.round((totalEnergy / total) * 10) : 50;
    const dominantMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "neutral";

    // Calculate percentages
    const moodDistribution: Record<string, number> = {};
    Object.entries(moodCounts).forEach(([mood, count]) => {
      moodDistribution[mood] = Math.round((count / Math.max(total, 1)) * 100);
    });

    // AI-generated promotional suggestion
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a hospitality marketing advisor. Based on real-time guest mood data, suggest the perfect promotional action." },
          {
            role: "user",
            content: `Current guest mood within ${radius}km:
- Total active guests: ${total}
- Dominant mood: ${dominantMood}
- Average energy: ${avgEnergy}/100
- Mood distribution: ${JSON.stringify(moodDistribution)}

What promotional action should this property push right now? Give a specific, actionable suggestion (e.g., "Push sunset yoga promo" or "Offer late checkout deals"). Max 2 sentences.`,
          },
        ],
      }),
    });

    let suggestedAction = "Monitor guest moods and prepare personalized offers.";
    if (aiResponse.ok) {
      const aiData = await aiResponse.json();
      suggestedAction = aiData.choices?.[0]?.message?.content || suggestedAction;
    }

    // Save snapshot
    const { data: snapshot, error: snapErr } = await supabase
      .from("emotion_pulse_snapshots")
      .insert({
        business_id: businessId,
        radius_km: radius,
        total_checkins: total,
        mood_distribution: moodDistribution,
        avg_energy: avgEnergy,
        dominant_mood: dominantMood,
        suggested_action: suggestedAction,
      })
      .select()
      .single();

    if (snapErr) console.error("Snapshot save error:", snapErr);

    return new Response(JSON.stringify({
      success: true,
      pulse: {
        total_checkins: total,
        mood_distribution: moodDistribution,
        avg_energy: avgEnergy,
        dominant_mood: dominantMood,
        suggested_action: suggestedAction,
        snapshot_id: snapshot?.id,
      },
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Emotion pulse error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
