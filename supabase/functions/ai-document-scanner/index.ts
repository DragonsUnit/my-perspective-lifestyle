import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { image, documentType } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
            content: "You are a document scanner AI. Extract structured information from travel documents.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Extract all information from this ${documentType}. Return JSON with: name, number, country, expiryDate, and a fields object with all extracted key-value pairs.` },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${image}` } },
            ],
          },
        ],
        tools: [{
          type: "function",
          function: {
            name: "extract_document",
            description: "Extract structured data from a travel document image",
            parameters: {
              type: "object",
              properties: {
                name: { type: "string", description: "Document holder name or document title" },
                number: { type: "string", description: "Document number" },
                country: { type: "string", description: "Issuing country" },
                expiryDate: { type: "string", description: "Expiry date in YYYY-MM-DD format" },
                fields: {
                  type: "object",
                  description: "All extracted key-value pairs",
                  additionalProperties: { type: "string" },
                },
              },
              required: ["name"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "extract_document" } },
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI processing failed");
    }

    const result = await response.json();
    const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall) {
      const document = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify({ document }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ document: null }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Scanner error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
