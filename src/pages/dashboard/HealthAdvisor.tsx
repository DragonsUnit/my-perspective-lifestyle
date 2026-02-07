import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Heart, Shield, Syringe, AlertTriangle, Hospital, Pill,
  Phone, Droplets, Sun, Search, MapPin, Clock, ChevronRight,
  Loader2, Activity, ThermometerSun, Bug, Utensils, GlassWater,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface HealthAdvice {
  destination: string;
  riskLevel: string;
  vaccinations: { name: string; required: boolean; recommended: boolean; notes: string }[];
  healthAlerts: { type: string; severity: string; title: string; description: string; precautions: string[] }[];
  nearbyMedical: { type: string; name: string; distance: string; address: string; emergencyNumber: string; open24h: boolean }[];
  emergencyInfo: { localEmergencyNumber: string; ambulanceNumber: string; policeNumber: string; nearestEmbassy: string };
  generalTips: string[];
  waterSafety: string;
  sunExposureRisk: string;
}

const riskColors = {
  low: "bg-green-500/10 text-green-600 border-green-500/20",
  medium: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  high: "bg-red-500/10 text-red-600 border-red-500/20",
};

const alertIcons: Record<string, any> = {
  disease: Bug,
  air_quality: ThermometerSun,
  food_safety: Utensils,
  water: GlassWater,
  insect: Bug,
};

const severityColors: Record<string, string> = {
  low: "bg-green-500/10 text-green-600",
  medium: "bg-yellow-500/10 text-yellow-600",
  high: "bg-red-500/10 text-red-600",
};

const HealthAdvisor = () => {
  const [destination, setDestination] = useState("");
  const [tripDuration, setTripDuration] = useState("7");
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<HealthAdvice | null>(null);
  const { toast } = useToast();

  const fetchAdvice = async () => {
    if (!destination.trim()) {
      toast({ title: "Enter a destination", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-health-advisor", {
        body: { destination, tripDuration: `${tripDuration} days` },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAdvice(data.healthAdvice);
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
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Health Advisor</h1>
            <p className="text-sm text-muted-foreground">Personalized travel health guidance powered by AI</p>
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
              placeholder="Where are you traveling? (e.g., Thailand, Brazil, Kenya)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="pl-10 h-12 rounded-xl"
              onKeyDown={(e) => e.key === "Enter" && fetchAdvice()}
            />
          </div>
          <div className="w-32 relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="number"
              placeholder="Days"
              value={tripDuration}
              onChange={(e) => setTripDuration(e.target.value)}
              className="pl-10 h-12 rounded-xl"
              min="1"
              max="365"
            />
          </div>
          <Button onClick={fetchAdvice} disabled={loading} className="h-12 px-6 rounded-xl">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span className="ml-2">{loading ? "Analyzing..." : "Get Advice"}</span>
          </Button>
        </div>
      </motion.div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {advice && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Risk Level + Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border-2">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`p-3 rounded-xl border ${riskColors[advice.riskLevel as keyof typeof riskColors] || riskColors.medium}`}>
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Risk Level</p>
                    <p className="text-lg font-bold capitalize text-foreground">{advice.riskLevel}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600">
                    <Droplets className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Water Safety</p>
                    <p className="text-lg font-bold capitalize text-foreground">{advice.waterSafety?.replace(/_/g, " ")}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-orange-500/10 text-orange-600">
                    <Sun className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Sun Exposure</p>
                    <p className="text-lg font-bold capitalize text-foreground">{advice.sunExposureRisk}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Vaccinations */}
            {advice.vaccinations?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Syringe className="w-5 h-5 text-primary" />
                    Vaccination Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {advice.vaccinations.map((v, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="flex items-start gap-3 p-3 rounded-xl bg-muted/50">
                      <div className={`mt-0.5 p-1.5 rounded-lg ${v.required ? "bg-red-500/10 text-red-600" : "bg-yellow-500/10 text-yellow-600"}`}>
                        <Syringe className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground">{v.name}</p>
                          <Badge variant={v.required ? "destructive" : "secondary"} className="text-[10px]">
                            {v.required ? "Required" : "Recommended"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">{v.notes}</p>
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Health Alerts */}
            {advice.healthAlerts?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                    Active Health Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {advice.healthAlerts.map((alert, i) => {
                    const Icon = alertIcons[alert.type] || AlertTriangle;
                    return (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className="p-4 rounded-xl border border-border bg-muted/30">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${severityColors[alert.severity] || severityColors.medium}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-foreground">{alert.title}</p>
                              <Badge className={severityColors[alert.severity]}>{alert.severity}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{alert.description}</p>
                            {alert.precautions?.length > 0 && (
                              <ul className="mt-2 space-y-1">
                                {alert.precautions.map((p, j) => (
                                  <li key={j} className="text-sm text-muted-foreground flex items-center gap-2">
                                    <ChevronRight className="w-3 h-3 text-primary" />
                                    {p}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Nearby Medical */}
            {advice.nearbyMedical?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Hospital className="w-5 h-5 text-blue-500" />
                    Medical Facilities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {advice.nearbyMedical.map((facility, i) => (
                      <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                        className="p-4 rounded-xl border border-border bg-muted/30">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            {facility.type === "hospital" && <Hospital className="w-4 h-4 text-red-500" />}
                            {facility.type === "clinic" && <Activity className="w-4 h-4 text-blue-500" />}
                            {facility.type === "pharmacy" && <Pill className="w-4 h-4 text-green-500" />}
                            <p className="font-semibold text-foreground text-sm">{facility.name}</p>
                          </div>
                          {facility.open24h && (
                            <Badge variant="outline" className="text-[10px] text-green-600 border-green-500/30">24H</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{facility.address}</p>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />{facility.distance}
                          </span>
                          {facility.emergencyNumber && (
                            <span className="text-xs text-primary flex items-center gap-1">
                              <Phone className="w-3 h-3" />{facility.emergencyNumber}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Emergency Info */}
            {advice.emergencyInfo && (
              <Card className="border-red-500/20 bg-red-500/5">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg text-red-600">
                    <Phone className="w-5 h-5" />
                    Emergency Contacts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { label: "Emergency", value: advice.emergencyInfo.localEmergencyNumber },
                      { label: "Ambulance", value: advice.emergencyInfo.ambulanceNumber },
                      { label: "Police", value: advice.emergencyInfo.policeNumber },
                      { label: "Embassy", value: advice.emergencyInfo.nearestEmbassy },
                    ].map((item, i) => (
                      <div key={i} className="p-3 rounded-xl bg-background border border-border text-center">
                        <p className="text-xs text-muted-foreground">{item.label}</p>
                        <p className="font-bold text-foreground mt-1 text-sm">{item.value || "N/A"}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* General Tips */}
            {advice.generalTips?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">💡 Health Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {advice.generalTips.map((tip, i) => (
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
      {!advice && !loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="text-center py-16">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center mb-4">
            <Heart className="w-10 h-10 text-emerald-500" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Your Travel Health Companion</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Enter your destination to get AI-powered vaccination recommendations, health alerts, nearby medical facilities, and emergency contacts.
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default HealthAdvisor;
