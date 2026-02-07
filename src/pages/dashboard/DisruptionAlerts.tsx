import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle, Cloud, Plane, Train, Bus, Car,
  MapPin, Clock, Search, Loader2, ChevronRight,
  Shield, Navigation, Zap, Wind, CloudRain, CloudLightning,
  ThermometerSun, ArrowRight, RotateCcw, DollarSign,
  Radio, CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DisruptionData {
  destination: string;
  overallRiskLevel: string;
  alerts: {
    id: string; type: string; severity: string; title: string; description: string;
    probability: number; expectedTime: string; duration: string; affectedServices: string[];
    alternatives: { option: string; details: string; estimatedCost: string; timeSaved: string }[];
  }[];
  weatherForecast: { summary: string; temperature: string; conditions: string; advisories: string[] };
  transportStatus: { mode: string; status: string; details: string }[];
  smartRerouting: { originalRoute: string; suggestedRoute: string; reason: string; timeDifference: string; costDifference: string }[];
  proactiveTips: string[];
}

const riskColors: Record<string, string> = {
  low: "bg-green-500/10 text-green-600 border-green-500/20",
  moderate: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  high: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  severe: "bg-red-500/10 text-red-600 border-red-500/20",
};

const severityStyles: Record<string, { bg: string; border: string }> = {
  info: { bg: "bg-blue-500/10", border: "border-blue-500/20" },
  warning: { bg: "bg-yellow-500/10", border: "border-yellow-500/20" },
  critical: { bg: "bg-red-500/10", border: "border-red-500/20" },
};

const typeIcons: Record<string, any> = {
  weather: CloudRain,
  transport: Train,
  strike: Radio,
  event: CalendarDays,
  political: Shield,
  natural_disaster: CloudLightning,
  health: ThermometerSun,
};

const transportIcons: Record<string, any> = {
  flight: Plane, train: Train, bus: Bus, car: Car, taxi: Car,
};

const statusColors: Record<string, string> = {
  normal: "text-green-600 bg-green-500/10",
  delays: "text-yellow-600 bg-yellow-500/10",
  disrupted: "text-orange-600 bg-orange-500/10",
  cancelled: "text-red-600 bg-red-500/10",
};

const DisruptionAlerts = () => {
  const [destination, setDestination] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DisruptionData | null>(null);
  const { toast } = useToast();

  const fetchAlerts = async () => {
    if (!destination.trim()) {
      toast({ title: "Enter a destination", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke("ai-disruption-alerts", {
        body: { destination, travelDates: "upcoming week", transportMode: "mixed" },
      });
      if (error) throw error;
      if (result?.error) throw new Error(result.error);
      setData(result.disruptions);
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-amber-500/25">
            <AlertTriangle className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Predictive Disruption Alerts</h1>
            <p className="text-sm text-muted-foreground">AI-powered travel disruption forecasting & smart rerouting</p>
          </div>
        </div>
      </motion.div>

      {/* Search */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-card border border-border rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Enter destination (e.g., Paris, Tokyo, New York)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="pl-10 h-12 rounded-xl"
              onKeyDown={(e) => e.key === "Enter" && fetchAlerts()}
            />
          </div>
          <Button onClick={fetchAlerts} disabled={loading} className="h-12 px-6 rounded-xl">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span className="ml-2">{loading ? "Scanning..." : "Scan for Disruptions"}</span>
          </Button>
        </div>
      </motion.div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {data && (
          <motion.div key="results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            {/* Risk Level + Weather */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="border-2">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`p-3 rounded-xl border ${riskColors[data.overallRiskLevel] || riskColors.moderate}`}>
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Overall Risk</p>
                    <p className="text-lg font-bold capitalize text-foreground">{data.overallRiskLevel}</p>
                  </div>
                </CardContent>
              </Card>
              {data.weatherForecast && (
                <Card>
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-500/10">
                      <Cloud className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground">{data.weatherForecast.temperature}</p>
                      <p className="text-sm font-medium text-foreground">{data.weatherForecast.conditions}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Transport Status */}
            {data.transportStatus?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Train className="w-5 h-5 text-primary" />
                    Transport Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {data.transportStatus.map((t, i) => {
                      const Icon = transportIcons[t.mode.toLowerCase()] || Plane;
                      return (
                        <div key={i} className="p-3 rounded-xl border border-border text-center">
                          <Icon className="w-5 h-5 mx-auto mb-1 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground capitalize">{t.mode}</p>
                          <Badge className={`mt-1 ${statusColors[t.status] || statusColors.normal}`}>{t.status}</Badge>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Active Alerts */}
            {data.alerts?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    Predictive Alerts ({data.alerts.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {data.alerts.map((alert, i) => {
                    const Icon = typeIcons[alert.type] || AlertTriangle;
                    const style = severityStyles[alert.severity] || severityStyles.info;
                    return (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className={`p-4 rounded-xl border ${style.border} ${style.bg}`}>
                        <div className="flex items-start gap-3">
                          <Icon className="w-5 h-5 mt-0.5 shrink-0" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-foreground">{alert.title}</p>
                              <Badge variant="outline" className="text-[10px]">{alert.probability}% likely</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{alert.description}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{alert.expectedTime}</span>
                              <span>Duration: {alert.duration}</span>
                            </div>
                            {alert.alternatives?.length > 0 && (
                              <div className="mt-3 space-y-2">
                                <p className="text-xs font-semibold text-foreground">Alternatives:</p>
                                {alert.alternatives.map((alt, j) => (
                                  <div key={j} className="flex items-start gap-2 p-2 rounded-lg bg-background/60">
                                    <Navigation className="w-3 h-3 mt-0.5 text-primary shrink-0" />
                                    <div>
                                      <p className="text-xs font-medium text-foreground">{alt.option}</p>
                                      <p className="text-xs text-muted-foreground">{alt.details}</p>
                                      <div className="flex gap-3 mt-1">
                                        {alt.estimatedCost && <span className="text-[10px] text-muted-foreground flex items-center gap-1"><DollarSign className="w-2.5 h-2.5" />{alt.estimatedCost}</span>}
                                        {alt.timeSaved && <span className="text-[10px] text-primary flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{alt.timeSaved}</span>}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Smart Rerouting */}
            {data.smartRerouting?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <RotateCcw className="w-5 h-5 text-primary" />
                    Smart Rerouting Suggestions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.smartRerouting.map((route, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      className="p-4 rounded-xl border border-border bg-muted/30">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-sm text-muted-foreground line-through">{route.originalRoute}</span>
                        <ArrowRight className="w-4 h-4 text-primary" />
                        <span className="text-sm font-semibold text-primary">{route.suggestedRoute}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{route.reason}</p>
                      <div className="flex gap-4 mt-2">
                        <span className="text-xs flex items-center gap-1 text-muted-foreground"><Clock className="w-3 h-3" />{route.timeDifference}</span>
                        <span className="text-xs flex items-center gap-1 text-muted-foreground"><DollarSign className="w-3 h-3" />{route.costDifference}</span>
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Proactive Tips */}
            {data.proactiveTips?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">⚡ Proactive Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {data.proactiveTips.map((tip, i) => (
                      <div key={i} className="flex items-start gap-2 p-2 rounded-lg">
                        <ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                        <p className="text-sm text-muted-foreground">{tip}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty State */}
      {!data && !loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="text-center py-16">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center mb-4">
            <AlertTriangle className="w-10 h-10 text-amber-500" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Travel Disruption Radar</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Enter your destination to get AI-powered predictions for weather events, transport delays, strikes, and smart rerouting alternatives.
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default DisruptionAlerts;
