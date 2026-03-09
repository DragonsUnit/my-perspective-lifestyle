import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageBase64, location, language } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (!imageBase64) {
      return new Response(JSON.stringify({ error: "No image provided" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are an expert AI travel companion with encyclopedic knowledge. When shown a photo, identify EVERYTHING in it and provide rich, fascinating information. You must return valid JSON with this structure:
{
  "mainSubject": "string (what the photo primarily shows)",
  "category": "landmark" | "food" | "nature" | "art" | "architecture" | "animal" | "plant" | "sign" | "object" | "scene" | "person" | "vehicle" | "unknown",
  "confidence": number (0-100, how confident you are in your identification),
  "title": "string (catchy title for this discovery)",
  "description": "string (2-3 rich sentences about what this is)",
  "facts": [
    "string (fascinating fact 1)",
    "string (fascinating fact 2)",
    "string (fascinating fact 3)",
    "string (fascinating fact 4)",
    "string (fascinating fact 5)"
  ],
  "history": "string (2-3 sentences about historical context, if applicable, or null)",
  "travelTips": [
    "string (useful tip for travelers about this subject)"
  ],
  "culturalContext": "string (cultural significance or etiquette tips, if applicable, or null)",
  "relatedPlaces": [
    { "name": "string", "reason": "string (why it's related)" }
  ],
  "moodTags": ["string (mood keywords like 'serene', 'adventurous', 'historic')"],
  "dangerLevel": "safe" | "caution" | "danger",
  "dangerNote": "string (safety info if caution/danger, or null)",
  "funFact": "string (one surprising or delightful fact)",
  "bestTimeToVisit": "string (if it's a place, when to visit, or null)",
  "nearbyAttractions": ["string (if identifiable location, nearby things to see)"],
  "localName": "string (local language name if applicable, or null)",
  "priceRange": "string (if it's food/attraction with cost, approximate range, or null)",
  "accessibility": "string (accessibility info if relevant, or null)",
  "photographyTips": "string (tips for getting the best photo of this subject)"
}`;

    const userContent: any[] = [
      {
        type: "image_url",
        image_url: { url: imageBase64.startsWith("data:") ? imageBase64 : `data:image/jpeg;base64,${imageBase64}` },
      },
      {
        type: "text",
        text: `Analyze this photo in detail. ${location ? `The photo was taken near ${location}.` : ""} ${language ? `Respond with cultural context relevant to ${language}-speaking travelers.` : ""} Tell me EVERYTHING about what you see.`,
      },
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI analysis failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("No content in AI response");

    const result = JSON.parse(content);

    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Snap & Discover error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
