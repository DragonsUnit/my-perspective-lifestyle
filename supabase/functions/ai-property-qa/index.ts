import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { question, service_id } = await req.json();
    if (!question || !service_id) throw new Error("question and service_id required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const [serviceRes, reviewsRes] = await Promise.all([
      supabase.from("business_services").select("*, business_profiles(business_name, description, city, country, operating_hours)").eq("id", service_id).single(),
      supabase.from("business_reviews").select("rating, title, content, customer_name").eq("service_id", service_id).order("created_at", { ascending: false }).limit(20),
    ]);

    const service = serviceRes.data;
    const reviews = reviewsRes.data || [];
    if (!service) throw new Error("Service not found");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: `You are a helpful property Q&A assistant for a travel booking platform. Answer questions about listings using the provided data. Be concise, friendly, and accurate. If you don't know something from the data, say so honestly. Reference reviews when relevant.` },
          { role: "user", content: `Property: ${service.title}\nDescription: ${service.description}\nLocation: ${service.location}\nPrice: ${service.base_price} ${service.currency}/${service.price_per}\nCapacity: ${service.max_capacity || "N/A"}\nDuration: ${service.duration_minutes || "N/A"} min\nAmenities: ${JSON.stringify(service.amenities)}\nInclusions: ${JSON.stringify(service.inclusions)}\nExclusions: ${JSON.stringify(service.exclusions)}\nCancellation: ${service.cancellation_policy || "Not specified"}\nBusiness: ${JSON.stringify(service.business_profiles)}\n\nRecent reviews:\n${reviews.map(r => `${r.customer_name} (${r.rating}★): ${r.content || r.title || "No text"}`).join("\n")}\n\nQuestion: ${question}` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "property_answer",
            description: "Answer about this property",
            parameters: {
              type: "object",
              properties: {
                answer: { type: "string" },
                confidence: { type: "string", enum: ["high", "medium", "low"] },
                sources: { type: "array", items: { type: "string" }, description: "What data sources were used: listing, reviews, inferred" },
                related_questions: { type: "array", items: { type: "string" }, description: "3 follow-up questions the user might ask" }
              },
              required: ["answer", "confidence", "related_questions"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "property_answer" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : { answer: "Sorry, I couldn't answer that.", confidence: "low", related_questions: [] };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: unknown) {
    console.error("property-qa error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
