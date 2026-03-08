import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query } = await req.json();
    if (!query?.trim()) throw new Error("Query is required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch data in parallel
    const [servicesRes, postsRes] = await Promise.all([
      supabase.from("business_services").select("id, title, short_description, category, base_price, currency, location, average_rating, total_reviews, images").eq("status", "active").limit(100),
      supabase.from("community_posts").select("id, content, location, likes_count, created_at").order("likes_count", { ascending: false }).limit(50),
    ]);

    const services = servicesRes.data || [];
    const posts = postsRes.data || [];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: `You are a travel search assistant. Given a natural language query and available data, return the most relevant results. Match semantically, not just keywords. Consider price ranges ("cheap", "luxury"), activities, locations, moods, and travel styles.` },
          { role: "user", content: `Query: "${query}"\n\nAvailable services:\n${JSON.stringify(services.map(s => ({ id: s.id, title: s.title, desc: s.short_description, cat: s.category, price: s.base_price, currency: s.currency, loc: s.location, rating: s.average_rating })))}\n\nCommunity posts:\n${JSON.stringify(posts.map(p => ({ id: p.id, content: p.content?.slice(0, 100), loc: p.location, likes: p.likes_count })))}` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "search_results",
            description: "Return ranked search results",
            parameters: {
              type: "object",
              properties: {
                interpretation: { type: "string", description: "How you understood the query" },
                service_ids: { type: "array", items: { type: "string" }, description: "Matching service IDs, ranked" },
                post_ids: { type: "array", items: { type: "string" }, description: "Matching community post IDs" },
                ai_suggestions: { type: "array", items: { type: "object", properties: { title: { type: "string" }, description: { type: "string" }, type: { type: "string" }, tags: { type: "array", items: { type: "string" } } }, required: ["title", "description", "type"] }, description: "AI-generated destination/activity suggestions beyond what's in the database" },
                filters_detected: { type: "object", properties: { price_range: { type: "string" }, location: { type: "string" }, category: { type: "string" }, mood: { type: "string" } } }
              },
              required: ["interpretation", "service_ids", "ai_suggestions"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "search_results" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : { interpretation: "No results", service_ids: [], ai_suggestions: [] };

    // Enrich with full service data
    const matchedServices = result.service_ids?.map((sid: string) => services.find(s => s.id === sid)).filter(Boolean) || [];
    const matchedPosts = result.post_ids?.map((pid: string) => posts.find(p => p.id === pid)).filter(Boolean) || [];

    return new Response(JSON.stringify({ ...result, services: matchedServices, posts: matchedPosts }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: unknown) {
    console.error("smart-search error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
