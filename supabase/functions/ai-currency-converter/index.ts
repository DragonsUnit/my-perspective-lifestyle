import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, base } = await req.json();

    // Use a free exchange rate API
    const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${base || "USD"}`);
    if (!response.ok) throw new Error("Failed to fetch rates");
    const data = await response.json();

    return new Response(JSON.stringify({ rates: data.rates, base: data.base }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Currency converter error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
