import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CloudRain, BatteryLow, Shield, HeartPulse, MapPin, Users,
  Sun, Wind, Thermometer, Coffee, Bell, BellOff, RefreshCw,
  Volume2, VolumeX, CheckCircle, X, Sparkles, Clock, AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface CompanionAlert {
  id: string;
  type: "weather" | "energy" | "safety" | "health" | "activity" | "crowd";
  priority: "low" | "medium" | "high";
  title: string;
  message: string;
  suggestion: string;
  icon: string;
  expiresInMinutes: number;
  dismissable: boolean;
  timestamp?: Date;
  dismissed?: boolean;
  responded?: boolean;
}

const iconMap: Record<string, React.ElementType> = {
  "cloud-rain": CloudRain,
  "battery-low": BatteryLow,
  shield: Shield,
  "heart-pulse": HeartPulse,
  "map-pin": MapPin,
  users: Users,
  sun: Sun,
  wind: Wind,
  thermometer: Thermometer,
  coffee: Coffee,
};

const typeColors: Record<string, string> = {
  weather: "from-blue-500/10 to-sky-500/10 border-blue-500/20",
  energy: "from-amber-500/10 to-yellow-500/10 border-amber-500/20",
  safety: "from-red-500/10 to-rose-500/10 border-red-500/20",
  health: "from-green-500/10 to-emerald-500/10 border-green-500/20",
  activity: "from-violet-500/10 to-purple-500/10 border-violet-500/20",
  crowd: "from-orange-500/10 to-amber-500/10 border-orange-500/20",
};

const typeIconColors: Record<string, string> = {
  weather: "text-blue-500",
  energy: "text-amber-500",
  safety: "text-red-500",
  health: "text-green-500",
  activity: "text-violet-500",
  crowd: "text-orange-500",
};

const priorityBadge: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function CompanionAlerts() {
  const [alerts, setAlerts] = useState<CompanionAlert[]>([]);
  const [companionMessage, setCompanionMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [alertHistory, setAlertHistory] = useState<CompanionAlert[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<CompanionAlert | null>(null);
  const [respondLoading, setRespondLoading] = useState(false);
  const [alertResponse, setAlertResponse] = useState<any>(null);
  const { user } = useAuth();

  const speak = useCallback((text: string) => {
    if (voiceEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    }
  }, [voiceEnabled]);

  const fetchAlerts = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      // Fetch latest mood data
      const { data: moodData } = await supabase
        .from("mood_checkins")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);

      const latestMood = moodData?.[0];

      const { data, error } = await supabase.functions.invoke("ai-companion-alerts", {
        body: {
          action: "generate_alerts",
          context: {
            mood: latestMood?.mood || "neutral",
            energyLevel: latestMood?.energy_level || 5,
            location: (latestMood?.context as any)?.location || "exploring",
            localTime: new Date().toLocaleTimeString(),
            weather: "partly cloudy, 26°C",
            currentActivity: "exploring",
            moodTrend: "stable",
          },
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const newAlerts = (data.result.alerts || []).map((a: any) => ({
        ...a,
        timestamp: new Date(),
        dismissed: false,
        responded: false,
      }));

      setAlerts(newAlerts);
      setCompanionMessage(data.result.companionMessage || "");
      setAlertHistory(prev => [...newAlerts, ...prev].slice(0, 50));

      // Speak the first high-priority alert
      const highAlert = newAlerts.find((a: CompanionAlert) => a.priority === "high");
      if (highAlert) {
        speak(`${highAlert.title}. ${highAlert.message}`);
      } else if (newAlerts.length > 0) {
        speak(data.result.companionMessage || newAlerts[0].message);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to fetch alerts");
    } finally {
      setLoading(false);
    }
  }, [user, speak]);

  useEffect(() => {
    if (alertsEnabled) fetchAlerts();
  }, [alertsEnabled, fetchAlerts]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    if (!alertsEnabled) return;
    const interval = setInterval(fetchAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [alertsEnabled, fetchAlerts]);

  const dismissAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, dismissed: true } : a));
  };

  const respondToAlert = async (alert: CompanionAlert, response: string) => {
    setSelectedAlert(alert);
    setRespondLoading(true);
    setAlertResponse(null);

    try {
      const { data, error } = await supabase.functions.invoke("ai-companion-alerts", {
        body: {
          action: "respond_to_alert",
          context: {
            alertTitle: alert.title,
            alertMessage: alert.message,
            userResponse: response,
            mood: "neutral",
            energyLevel: 5,
          },
        },
      });

      if (error) throw error;
      setAlertResponse(data.result);
      speak(data.result.response);
      setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, responded: true } : a));
    } catch (e: any) {
      toast.error(e.message || "Failed to respond");
    } finally {
      setRespondLoading(false);
    }
  };

  const activeAlerts = alerts.filter(a => !a.dismissed);
  const dismissedCount = alerts.filter(a => a.dismissed).length;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Bell className="w-6 h-6 text-primary" />
            Companion Alerts
          </h1>
          <p className="text-muted-foreground mt-1">Proactive nudges from Aero to keep you comfortable and safe</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {voiceEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-muted-foreground" />}
            <Switch checked={voiceEnabled} onCheckedChange={setVoiceEnabled} />
          </div>
          <div className="flex items-center gap-2">
            {alertsEnabled ? <Bell className="w-4 h-4 text-primary" /> : <BellOff className="w-4 h-4 text-muted-foreground" />}
            <Switch checked={alertsEnabled} onCheckedChange={setAlertsEnabled} />
          </div>
          <Button variant="outline" size="sm" onClick={fetchAlerts} disabled={loading} className="rounded-xl">
            <RefreshCw className={cn("w-4 h-4 mr-1", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Companion Status */}
      {companionMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-primary/5 via-accent/5 to-secondary/5 rounded-2xl p-4 border border-primary/10 flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <p className="text-xs font-semibold text-primary">Aero says</p>
            <p className="text-sm">{companionMessage}</p>
          </div>
        </motion.div>
      )}

      {/* Active Alerts */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Active Alerts ({activeAlerts.length})
          </h2>
          {dismissedCount > 0 && (
            <span className="text-xs text-muted-foreground">{dismissedCount} dismissed</span>
          )}
        </div>

        {loading && alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-10 h-10 rounded-full border-3 border-primary/20 border-t-primary"
            />
            <p className="text-sm text-muted-foreground">Aero is scanning your surroundings...</p>
          </div>
        ) : activeAlerts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 bg-muted/20 rounded-2xl border border-border"
          >
            <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
            <p className="font-medium">All clear!</p>
            <p className="text-sm text-muted-foreground mt-1">No alerts right now. Enjoy your journey! 🌟</p>
          </motion.div>
        ) : (
          <AnimatePresence mode="popLayout">
            {activeAlerts.map((alert, i) => {
              const AlertIcon = iconMap[alert.icon] || Bell;
              return (
                <motion.div
                  key={alert.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20, height: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={cn(
                    "bg-gradient-to-br border rounded-2xl p-4 relative group",
                    typeColors[alert.type] || typeColors.activity
                  )}
                >
                  {alert.dismissable && (
                    <button
                      onClick={() => dismissAlert(alert.id)}
                      className="absolute top-3 right-3 w-6 h-6 rounded-full bg-muted/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  <div className="flex items-start gap-3">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-background/60", typeIconColors[alert.type])}>
                      <AlertIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-bold">{alert.title}</h3>
                        <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase", priorityBadge[alert.priority])}>
                          {alert.priority}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{alert.message}</p>
                      <div className="mt-2 bg-background/40 rounded-lg p-2">
                        <p className="text-xs font-medium text-primary">💡 {alert.suggestion}</p>
                      </div>
                      <div className="flex items-center gap-3 mt-3">
                        <Button
                          size="sm"
                          variant="default"
                          className="rounded-lg h-8 text-xs"
                          disabled={alert.responded}
                          onClick={() => respondToAlert(alert, "yes, sounds good")}
                        >
                          {alert.responded ? <><CheckCircle className="w-3 h-3 mr-1" /> Noted</> : "Sounds good"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="rounded-lg h-8 text-xs"
                          onClick={() => respondToAlert(alert, "tell me more")}
                        >
                          Tell me more
                        </Button>
                        <div className="flex items-center gap-1 ml-auto text-[10px] text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {alert.expiresInMinutes}m
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Response Panel */}
      <AnimatePresence>
        {selectedAlert && alertResponse && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl p-5 border border-primary/10"
          >
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-primary mt-0.5" />
              <div className="space-y-2">
                <p className="text-sm font-medium">Re: {selectedAlert.title}</p>
                <p className="text-sm leading-relaxed">{alertResponse.response}</p>
                {alertResponse.adjustedPlan && (
                  <div className="bg-background/50 rounded-lg p-3 mt-2">
                    <p className="text-xs font-semibold text-muted-foreground mb-1">📋 Adjusted Plan</p>
                    <p className="text-sm">{alertResponse.adjustedPlan}</p>
                  </div>
                )}
                {alertResponse.alternativeAction && (
                  <p className="text-xs text-muted-foreground italic">Alternative: {alertResponse.alternativeAction}</p>
                )}
                <Button size="sm" variant="ghost" onClick={() => { setSelectedAlert(null); setAlertResponse(null); }} className="text-xs">
                  Dismiss
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Alert History */}
      {alertHistory.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Recent Alert History
          </h2>
          <div className="space-y-2">
            {alertHistory.slice(0, 10).map((alert, i) => {
              const AlertIcon = iconMap[alert.icon] || Bell;
              return (
                <div key={`history-${alert.id}-${i}`} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-muted/20 border border-border/50">
                  <AlertIcon className={cn("w-4 h-4 shrink-0", typeIconColors[alert.type])} />
                  <span className="text-sm flex-1 truncate">{alert.title}</span>
                  <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded-full", priorityBadge[alert.priority])}>
                    {alert.priority}
                  </span>
                  {alert.timestamp && (
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(alert.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Alert Preferences */}
      <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Settings2Icon className="w-4 h-4 text-muted-foreground" />
          Alert Preferences
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {(["weather", "energy", "safety", "health", "activity", "crowd"] as const).map(type => (
            <label key={type} className="flex items-center justify-between p-3 rounded-xl bg-muted/20 border border-border/50 cursor-pointer hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-full", typeIconColors[type]?.replace("text-", "bg-"))} />
                <span className="text-sm font-medium capitalize">{type}</span>
              </div>
              <Switch defaultChecked />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

function Settings2Icon(props: React.SVGProps<SVGSVGElement>) {
  return <AlertTriangle {...props as any} />;
}
