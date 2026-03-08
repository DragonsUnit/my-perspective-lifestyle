import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function detectMoods(prompt: string): string[] {
  const moodKeywords: Record<string, string[]> = {
    calm: ["calm", "serene", "peaceful", "relaxed", "tranquil", "quiet", "sunset"],
    adventurous: ["adventure", "thrill", "exciting", "explore", "trek", "hike", "safari"],
    romantic: ["romantic", "couple", "love", "honeymoon", "candle", "intimate"],
    "family-friendly": ["family", "kids", "children", "fun", "play", "safe"],
  };
  const lower = prompt.toLowerCase();
  const detected = Object.entries(moodKeywords)
    .filter(([_, kw]) => kw.some((k) => lower.includes(k)))
    .map(([mood]) => mood);
  return detected.length > 0 ? detected : ["calm"];
}

async function generateAndUploadImage(
  apiKey: string,
  supabase: any,
  businessId: string,
  imagePrompt: string
): Promise<string> {
  const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-image",
      messages: [
        {
          role: "user",
          content: `Create a stunning, high-quality tourism promotional photograph: ${imagePrompt}. Make it look professional, vibrant, and aspirational for travelers. No text or watermarks in the image. Clean background with natural lighting.`,
        },
      ],
      modalities: ["image", "text"],
    }),
  });

  if (!aiResponse.ok) {
    const status = aiResponse.status;
    throw new Error(`AI_ERROR_${status}`);
  }

  const aiData = await aiResponse.json();
  const imageData = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!imageData) throw new Error("No image generated");

  const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
  const imageBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
  const fileName = `${businessId}/studio-${Date.now()}-${Math.random().toString(36).slice(2)}.png`;

  const { error: uploadError } = await supabase.storage
    .from("service-images")
    .upload(fileName, imageBytes, { contentType: "image/png", upsert: false });

  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  const { data: urlData } = supabase.storage.from("service-images").getPublicUrl(fileName);
  return urlData.publicUrl;
}

async function updateUsage(supabase: any, businessId: string, type: "image" | "video") {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const { data: existing } = await supabase
    .from("studio_usage")
    .select("*")
    .eq("business_id", businessId)
    .eq("month", currentMonth)
    .single();

  const field = type === "image" ? "image_count" : "video_count";

  if (existing) {
    await supabase
      .from("studio_usage")
      .update({ [field]: (existing[field] || 0) + 1 })
      .eq("id", existing.id);
  } else {
    await supabase.from("studio_usage").insert({
      business_id: businessId,
      month: currentMonth,
      [field]: 1,
    });
  }
}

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

    const body = await req.json();
    const { prompt, businessId, mediaId, action } = body;

    // ─── Generate Image ─────────────────────────────────────────
    if (action === "generate-image") {
      const detectedMoods = detectMoods(prompt);

      let mediaUrl: string;
      try {
        mediaUrl = await generateAndUploadImage(LOVABLE_API_KEY, supabase, businessId, prompt);
      } catch (e: any) {
        if (e.message === "AI_ERROR_429") {
          return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), {
            status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (e.message === "AI_ERROR_402") {
          return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
            status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        throw e;
      }

      const { data: media, error: insertError } = await supabase
        .from("studio_media")
        .insert({
          business_id: businessId,
          prompt,
          media_type: "image",
          media_url: mediaUrl,
          mood_tags: detectedMoods,
          is_verified: false,
          status: "completed",
          metadata: { generated_by: "gemini-flash-image", mood_detected: detectedMoods },
        })
        .select()
        .single();

      if (insertError) throw new Error(`DB insert failed: ${insertError.message}`);
      await updateUsage(supabase, businessId, "image");

      return new Response(JSON.stringify({ success: true, media }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Generate Video Storyboard ──────────────────────────────
    if (action === "generate-video") {
      const detectedMoods = detectMoods(prompt);
      const duration = body.duration || 30;

      // Generate 3 keyframe images representing start, middle, and end of the video
      const keyframePrompts = [
        `Opening establishing shot: ${prompt}. Wide angle, early moment, cinematic.`,
        `Mid-scene highlight: ${prompt}. Close-up detail or action moment, dynamic composition.`,
        `Closing hero shot: ${prompt}. Golden hour or dramatic lighting, aspirational and memorable.`,
      ];

      const keyframes: { time: number; url: string; description: string }[] = [];

      for (let i = 0; i < keyframePrompts.length; i++) {
        try {
          const url = await generateAndUploadImage(LOVABLE_API_KEY, supabase, businessId, keyframePrompts[i]);
          keyframes.push({
            time: i === 0 ? 0 : i === 1 ? Math.floor(duration / 2) : duration,
            url,
            description: i === 0 ? "Opening shot" : i === 1 ? "Mid highlight" : "Closing shot",
          });
        } catch (e: any) {
          if (e.message === "AI_ERROR_429") {
            return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), {
              status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          if (e.message === "AI_ERROR_402") {
            return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
              status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          throw e;
        }
      }

      // Use AI to generate a video script/storyboard description
      const scriptResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: "You are a professional tourism video director. Create a brief, vivid storyboard script for a promotional tourism video. Keep it under 150 words. Include shot descriptions, transitions, and suggested background music style.",
            },
            {
              role: "user",
              content: `Create a ${duration}-second video storyboard for: ${prompt}. Moods: ${detectedMoods.join(", ")}.`,
            },
          ],
        }),
      });

      let script = "";
      if (scriptResponse.ok) {
        const scriptData = await scriptResponse.json();
        script = scriptData.choices?.[0]?.message?.content || "";
      }

      const { data: media, error: insertError } = await supabase
        .from("studio_media")
        .insert({
          business_id: businessId,
          prompt,
          media_type: "video",
          media_url: keyframes[0]?.url || null,
          thumbnail_url: keyframes[0]?.url || null,
          mood_tags: detectedMoods,
          is_verified: false,
          status: "completed",
          metadata: {
            generated_by: "storyboard-preview",
            mood_detected: detectedMoods,
            duration_seconds: duration,
            keyframes,
            script,
            video_api: "pending_connection",
            note: "Storyboard preview — connect RunwayML, Luma, or Replicate for full video rendering",
          },
        })
        .select()
        .single();

      if (insertError) throw new Error(`DB insert failed: ${insertError.message}`);
      await updateUsage(supabase, businessId, "video");

      return new Response(JSON.stringify({ success: true, media }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Update Media ───────────────────────────────────────────
    if (action === "update-media") {
      const { updates } = body;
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
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Media studio error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
