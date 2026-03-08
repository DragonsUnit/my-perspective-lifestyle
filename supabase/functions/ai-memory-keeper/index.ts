import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, entries, memory, searchQuery, moodHistory } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "generate_highlights") {
      systemPrompt = `You are Aero, a travel companion creating beautiful trip memory highlights. You write warm, evocative, and personal summaries that capture the essence of a traveler's experience. Return JSON:
{
  "summary": "string (2-3 paragraph poetic summary of the trip, weaving together moments, moods, and discoveries)",
  "highlights": [
    {
      "title": "string (catchy highlight title, 3-6 words)",
      "description": "string (1-2 sentences capturing this moment beautifully)",
      "mood": "string (the emotional tone)",
      "icon": "sunrise" | "sunset" | "food" | "adventure" | "calm" | "discovery" | "connection" | "nature" | "city" | "beach"
    }
  ],
  "travelPersonality": "string (1 sentence describing what this trip reveals about the traveler)",
  "favoriteQuote": "string (a short inspirational or reflective quote that fits this trip)"
}`;
      userPrompt = `Create beautiful highlights for this trip:
Title: "${memory?.title || 'My Trip'}"
Destination: ${memory?.destination || 'unknown'}
Dates: ${memory?.start_date || '?'} to ${memory?.end_date || '?'}

Memory entries:
${JSON.stringify(entries || [])}

Past mood patterns: ${JSON.stringify(moodHistory || [])}

Create 4-6 meaningful highlights that capture the essence of their journey.`;

    } else if (action === "caption_photo") {
      systemPrompt = `You are Aero. Generate a beautiful, evocative caption for a travel photo. Return JSON:
{
  "caption": "string (1-2 sentence poetic caption)",
  "tags": ["string (relevant tags, 3-5)"],
  "mood": "string (emotional tone of the moment)"
}`;
      userPrompt = `Generate a caption for a travel photo:
Location: ${memory?.location || 'unknown'}
Trip destination: ${memory?.destination || 'unknown'}
Current mood: ${memory?.mood || 'neutral'}
Notes: ${memory?.notes || 'none'}
Time of day: ${memory?.timeOfDay || new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}`;

    } else if (action === "search_memories") {
      systemPrompt = `You are Aero, helping a traveler search through their memory archive. Analyze the search query and return structured search parameters. Return JSON:
{
  "interpretation": "string (what you think they're looking for, 1 sentence)",
  "searchTerms": ["string (key terms to search for)"],
  "moodFilter": "string | null (if searching by mood: happy, calm, adventurous, etc.)",
  "locationFilter": "string | null (if searching by location)",
  "timeFilter": "string | null (if searching by time period)",
  "suggestedQuery": "string (refined search suggestion)"
}`;
      userPrompt = `The traveler is searching their memories for: "${searchQuery}"
Help interpret this search to find the right memories.`;

    } else if (action === "voice_note_summary") {
      systemPrompt = `You are Aero, turning a voice note transcription into a polished memory entry. Return JSON:
{
  "title": "string (short evocative title, 3-6 words)",
  "polishedContent": "string (cleaned up and slightly enhanced version of the voice note, keeping the personal voice)",
  "mood": "string (detected mood)",
  "keyMoment": "string (the most memorable detail from the note)",
  "tags": ["string (relevant tags)"]
}`;
      userPrompt = `Polish this voice note into a memory entry:
Transcription: "${memory?.transcription || ''}"
Location: ${memory?.location || 'unknown'}
Trip: ${memory?.tripTitle || 'unknown'}`;

    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI request failed" }), {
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
    console.error("memory keeper error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
