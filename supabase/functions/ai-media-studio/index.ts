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

    const { prompt, businessId, mediaId, action } = await req.json();

    if (action === "generate-image") {
      // Detect mood tags from prompt
      const moodKeywords: Record<string, string[]> = {
        calm: ["calm", "serene", "peaceful", "relaxed", "tranquil", "quiet", "sunset"],
        adventurous: ["adventure", "thrill", "exciting", "explore", "trek", "hike", "safari"],
        romantic: ["romantic", "couple", "love", "honeymoon", "candle", "intimate"],
        "family-friendly": ["family", "kids", "children", "fun", "play", "safe"],
      };
      const lowerPrompt = prompt.toLowerCase();
      const detectedMoods = Object.entries(moodKeywords)
        .filter(([_, keywords]) => keywords.some((k) => lowerPrompt.includes(k)))
        .map(([mood]) => mood);
      if (detectedMoods.length === 0) detectedMoods.push("calm");

      // Generate image via Lovable AI (Gemini image model)
      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [
            {
              role: "user",
              content: `Create a stunning, high-quality tourism promotional photograph: ${prompt}. Make it look professional, vibrant, and aspirational for travelers. No text or watermarks in the image. Clean background with natural lighting.`,
            },
          ],
          modalities: ["image", "text"],
        }),
      });

      if (!aiResponse.ok) {
        const status = aiResponse.status;
        if (status === 429) {
          return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (status === 402) {
          return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        throw new Error(`AI generation failed: ${status}`);
      }

      const aiData = await aiResponse.json();
      const imageData = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;

      if (!imageData) throw new Error("No image generated");

      // Upload to Supabase storage
      const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
      const imageBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
      const fileName = `${businessId}/studio-${Date.now()}-${Math.random().toString(36).slice(2)}.png`;

      const { error: uploadError } = await supabase.storage
        .from("service-images")
        .upload(fileName, imageBytes, { contentType: "image/png", upsert: false });

      if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

      const { data: urlData } = supabase.storage.from("service-images").getPublicUrl(fileName);

      // Save to studio_media
      const { data: media, error: insertError } = await supabase
        .from("studio_media")
        .insert({
          business_id: businessId,
          prompt,
          media_type: "image",
          media_url: urlData.publicUrl,
          mood_tags: detectedMoods,
          is_verified: false,
          status: "completed",
          metadata: { generated_by: "gemini-flash-image", mood_detected: detectedMoods },
        })
        .select()
        .single();

      if (insertError) throw new Error(`DB insert failed: ${insertError.message}`);

      // Update usage
      const currentMonth = new Date().toISOString().slice(0, 7);
      const { data: existing } = await supabase
        .from("studio_usage")
        .select("*")
        .eq("business_id", businessId)
        .eq("month", currentMonth)
        .single();

      if (existing) {
        await supabase
          .from("studio_usage")
          .update({ image_count: existing.image_count + 1 })
          .eq("id", existing.id);
      } else {
        await supabase.from("studio_usage").insert({
          business_id: businessId,
          month: currentMonth,
          image_count: 1,
        });
      }

      return new Response(JSON.stringify({ success: true, media }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "update-media") {
      const { updates } = await req.json();
      const { error } = await supabase
        .from("studio_media")
        .update(updates)
        .eq("id", mediaId);

      if (error) throw error;
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Media studio error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
