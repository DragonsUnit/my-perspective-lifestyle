import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  BarChart3,
  Zap,
  ArrowRight,
  Check,
  Loader2,
  Info
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Service {
  id: string;
  title: string;
  base_price: number;
  dynamic_pricing_enabled: boolean;
  total_bookings: number;
  average_rating: number;
}

interface PricingSuggestion {
  service_id: string;
  service_title: string;
  current_price: number;
  suggested_price: number;
  change_percentage: number;
  demand_score: number;
  reasoning: string;
  confidence: number;
}

export default function AIPricing() {
  const { profile } = useOutletContext<{ profile: any }>();
  const [services, setServices] = useState<Service[]>([]);
  const [suggestions, setSuggestions] = useState<PricingSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (profile?.id) {
      fetchServices();
    }
  }, [profile?.id]);

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from("business_services")
        .select("id, title, base_price, dynamic_pricing_enabled, total_bookings, average_rating")
        .eq("business_id", profile.id)
        .eq("status", "active");

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setLoading(false);
    }
  };

  const analyzeAllServices = async () => {
    setAnalyzing(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-pricing-optimizer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            services: services.map((s) => ({
              id: s.id,
              title: s.title,
              base_price: s.base_price,
              total_bookings: s.total_bookings,
              average_rating: s.average_rating,
            })),
            business_type: profile.business_type,
          }),
        }
      );

      if (!response.ok) throw new Error("Failed to analyze");

      const data = await response.json();
      setSuggestions(data.suggestions || []);

      toast({
        title: "Analysis Complete",
        description: `Generated ${data.suggestions?.length || 0} pricing recommendations`,
      });
    } catch (error) {
      console.error("Error analyzing:", error);
      toast({
        title: "Analysis Failed",
        description: "Could not generate pricing suggestions",
        variant: "destructive",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const applySuggestion = async (suggestion: PricingSuggestion) => {
    try {
      const { error } = await supabase
        .from("business_services")
        .update({ base_price: suggestion.suggested_price })
        .eq("id", suggestion.service_id);

      if (error) throw error;

      // Log the pricing change
      await supabase.from("ai_pricing_logs").insert({
        service_id: suggestion.service_id,
        suggested_price: suggestion.suggested_price,
        current_price: suggestion.current_price,
        demand_score: suggestion.demand_score,
        reasoning: suggestion.reasoning,
        was_applied: true,
      });

      // Update local state
      setServices((prev) =>
        prev.map((s) =>
          s.id === suggestion.service_id ? { ...s, base_price: suggestion.suggested_price } : s
        )
      );
      setSuggestions((prev) => prev.filter((s) => s.service_id !== suggestion.service_id));

      toast({
        title: "Price Updated",
        description: `${suggestion.service_title} price updated to $${suggestion.suggested_price}`,
      });
    } catch (error) {
      console.error("Error applying suggestion:", error);
      toast({
        title: "Error",
        description: "Failed to apply price change",
        variant: "destructive",
      });
    }
  };

  const toggleDynamicPricing = async (serviceId: string, enabled: boolean) => {
    try {
      const { error } = await supabase
        .from("business_services")
        .update({ dynamic_pricing_enabled: enabled })
        .eq("id", serviceId);

      if (error) throw error;

      setServices((prev) =>
        prev.map((s) => (s.id === serviceId ? { ...s, dynamic_pricing_enabled: enabled } : s))
      );

      toast({
        title: enabled ? "Dynamic Pricing Enabled" : "Dynamic Pricing Disabled",
        description: enabled
          ? "AI will automatically adjust prices based on demand"
          : "Prices will remain at base rate",
      });
    } catch (error) {
      console.error("Error toggling dynamic pricing:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            AI Pricing Optimizer
          </h1>
          <p className="text-muted-foreground">
            Smart pricing recommendations powered by AI to maximize your revenue
          </p>
        </div>
        <Button onClick={analyzeAllServices} disabled={analyzing || services.length === 0}>
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Analyze All Services
            </>
          )}
        </Button>
      </div>

      {/* Info Banner */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-primary mt-0.5" />
          <div>
            <p className="font-medium">How AI Pricing Works</p>
            <p className="text-sm text-muted-foreground mt-1">
              Our AI analyzes demand patterns, seasonal trends, competitor pricing, and your booking
              history to suggest optimal prices. Enable dynamic pricing for automatic adjustments.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Pricing Recommendations</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suggestions.map((suggestion, index) => (
              <motion.div
                key={suggestion.service_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-base">{suggestion.service_title}</CardTitle>
                      <Badge
                        variant={suggestion.change_percentage > 0 ? "default" : "secondary"}
                        className={
                          suggestion.change_percentage > 0
                            ? "bg-green-500/10 text-green-600 border-green-500/20"
                            : "bg-red-500/10 text-red-600 border-red-500/20"
                        }
                      >
                        {suggestion.change_percentage > 0 ? (
                          <TrendingUp className="w-3 h-3 mr-1" />
                        ) : (
                          <TrendingDown className="w-3 h-3 mr-1" />
                        )}
                        {suggestion.change_percentage > 0 ? "+" : ""}
                        {suggestion.change_percentage.toFixed(1)}%
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Current</p>
                        <p className="text-xl font-bold">${suggestion.current_price}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-muted-foreground" />
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Suggested</p>
                        <p className="text-xl font-bold text-primary">${suggestion.suggested_price}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Demand Score</span>
                        <span className="font-medium">{(suggestion.demand_score * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={suggestion.demand_score * 100} className="h-2" />
                    </div>

                    <p className="text-sm text-muted-foreground">{suggestion.reasoning}</p>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() =>
                          setSuggestions((prev) =>
                            prev.filter((s) => s.service_id !== suggestion.service_id)
                          )
                        }
                      >
                        Dismiss
                      </Button>
                      <Button className="flex-1" onClick={() => applySuggestion(suggestion)}>
                        <Check className="w-4 h-4 mr-2" />
                        Apply
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Services List */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Your Services</h2>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="h-6 bg-muted animate-pulse rounded mb-4" />
                  <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : services.length === 0 ? (
          <Card className="p-8 text-center">
            <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground/50" />
            <p className="mt-4 text-muted-foreground">No active services to analyze</p>
            <p className="text-sm text-muted-foreground">
              Add and activate services to use AI pricing optimization
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service) => (
              <Card key={service.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold">{service.title}</h3>
                      <div className="flex items-center gap-1 mt-1">
                        <DollarSign className="w-4 h-4 text-primary" />
                        <span className="text-xl font-bold">{service.base_price}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <Label htmlFor={`dynamic-${service.id}`} className="text-sm">
                        Dynamic Pricing
                      </Label>
                    </div>
                    <Switch
                      id={`dynamic-${service.id}`}
                      checked={service.dynamic_pricing_enabled}
                      onCheckedChange={(checked) => toggleDynamicPricing(service.id, checked)}
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
                    <span>{service.total_bookings} bookings</span>
                    <span>★ {service.average_rating?.toFixed(1) || "N/A"}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
