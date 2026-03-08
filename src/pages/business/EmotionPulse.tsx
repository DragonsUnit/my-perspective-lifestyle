import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Activity, RefreshCw, Loader2, Zap, Users, TrendingUp, Megaphone, Clock } from "lucide-react";
import { toast } from "sonner";

const MOOD_COLORS: Record<string, string> = {
  happy: "bg-yellow-400",
  relaxed: "bg-green-400",
  excited: "bg-orange-400",
  tired: "bg-blue-400",
  stressed: "bg-red-400",
  anxious: "bg-purple-400",
  adventurous: "bg-amber-500",
  neutral: "bg-gray-400",
  calm: "bg-teal-400",
  energetic: "bg-pink-400",
};

const MOOD_EMOJIS: Record<string, string> = {
  happy: "😊",
  relaxed: "😌",
  excited: "🤩",
  tired: "😴",
  stressed: "😰",
  anxious: "😟",
  adventurous: "🧭",
  neutral: "😐",
  calm: "🧘",
  energetic: "⚡",
};

interface PulseData {
  total_checkins: number;
  mood_distribution: Record<string, number>;
  avg_energy: number;
  dominant_mood: string;
  suggested_action: string;
  snapshot_id?: string;
}

interface HistoryEntry {
  id: string;
  snapshot_time: string;
  total_checkins: number;
  mood_distribution: any;
  avg_energy: number;
  dominant_mood: string;
  suggested_action: string;
}

export default function EmotionPulse() {
  const { profile } = useOutletContext<{ profile: any }>();
  const [pulse, setPulse] = useState<PulseData | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [radiusKm, setRadiusKm] = useState([5]);

  useEffect(() => {
    if (profile?.id) {
      fetchHistory();
    }
  }, [profile?.id]);

  const fetchHistory = async () => {
    const { data } = await supabase
      .from("emotion_pulse_snapshots")
      .select("*")
      .eq("business_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (data) setHistory(data);
  };

  const refreshPulse = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-emotion-pulse", {
        body: {
          businessId: profile.id,
          latitude: profile.latitude || 6.9271,
          longitude: profile.longitude || 79.8612,
          radiusKm: radiusKm[0],
        },
      });

      if (error) throw error;
      if (data?.pulse) {
        setPulse(data.pulse);
        fetchHistory();
        toast.success("Emotion pulse refreshed!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch emotion pulse");
    } finally {
      setLoading(false);
    }
  };

  const moodEntries = pulse ? Object.entries(pulse.mood_distribution).sort((a, b) => b[1] - a[1]) : [];
  const dominantPct = moodEntries[0]?.[1] || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="w-6 h-6 text-secondary" />
            Emotion Pulse Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Real-time anonymized emotional heatmap for your area
          </p>
        </div>
        <Button onClick={refreshPulse} disabled={loading} className="gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Scan Now
        </Button>
      </div>

      {/* Radius Control */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium whitespace-nowrap">Scan Radius: {radiusKm[0]} km</span>
            <Slider min={1} max={20} step={1} value={radiusKm} onValueChange={setRadiusKm} className="flex-1" />
          </div>
        </CardContent>
      </Card>

      {pulse ? (
        <>
          {/* Main Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <Users className="w-6 h-6 mx-auto mb-2 text-primary" />
                <p className="text-3xl font-bold">{pulse.total_checkins}</p>
                <p className="text-xs text-muted-foreground">Active Guests Nearby</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <span className="text-3xl block mb-1">{MOOD_EMOJIS[pulse.dominant_mood] || "😐"}</span>
                <p className="text-lg font-bold capitalize">{pulse.dominant_mood}</p>
                <p className="text-xs text-muted-foreground">Dominant Mood</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <Zap className="w-6 h-6 mx-auto mb-2 text-secondary" />
                <p className="text-3xl font-bold">{pulse.avg_energy}</p>
                <p className="text-xs text-muted-foreground">Avg Energy Level</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <TrendingUp className="w-6 h-6 mx-auto mb-2 text-accent" />
                <p className="text-3xl font-bold">{dominantPct}%</p>
                <p className="text-xs text-muted-foreground capitalize">{moodEntries[0]?.[0] || "-"} Rate</p>
              </CardContent>
            </Card>
          </div>

          {/* Mood Heatmap Bar */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Mood Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Visual bar */}
              <div className="flex rounded-full overflow-hidden h-8 mb-4">
                {moodEntries.map(([mood, pct]) => (
                  <motion.div
                    key={mood}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.6 }}
                    className={`${MOOD_COLORS[mood] || "bg-muted"} flex items-center justify-center`}
                    title={`${mood}: ${pct}%`}
                  >
                    {pct > 10 && <span className="text-xs font-medium text-white">{MOOD_EMOJIS[mood]}</span>}
                  </motion.div>
                ))}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-3">
                {moodEntries.map(([mood, pct]) => (
                  <div key={mood} className="flex items-center gap-1.5">
                    <div className={`w-3 h-3 rounded-full ${MOOD_COLORS[mood] || "bg-muted"}`} />
                    <span className="text-xs capitalize">{mood}</span>
                    <span className="text-xs text-muted-foreground">{pct}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* AI Suggestion */}
          <Card className="border-secondary/30 bg-gradient-to-r from-secondary/5 to-accent/5">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                  <Megaphone className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">AI Promotional Suggestion</h3>
                  <p className="text-sm text-muted-foreground">{pulse.suggested_action}</p>
                  <Button size="sm" className="mt-3 gap-2">
                    <Megaphone className="w-3 h-3" /> Push Promo Now
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card className="text-center py-16">
          <CardContent>
            <Activity className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Pulse Data Yet</h3>
            <p className="text-muted-foreground mb-4">
              Scan your area to see the live emotional heatmap of nearby guests
            </p>
            <Button onClick={refreshPulse} disabled={loading} className="gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Run First Scan
            </Button>
          </CardContent>
        </Card>
      )}

      {/* History */}
      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5" /> Recent Snapshots
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {history.map((h) => (
                <div key={h.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{MOOD_EMOJIS[h.dominant_mood] || "😐"}</span>
                    <div>
                      <p className="text-sm font-medium capitalize">{h.dominant_mood} dominant</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(h.snapshot_time).toLocaleString()} · {h.total_checkins} guests
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary">Energy {h.avg_energy}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
