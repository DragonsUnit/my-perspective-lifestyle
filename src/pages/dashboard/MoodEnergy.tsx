import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, TrendingUp, Brain, Smile, Frown, Meh, Zap, BatteryLow,
  Sunset, BarChart3, Calendar, Clock, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { format, subDays, startOfDay } from "date-fns";

interface MoodCheckin {
  id: string;
  mood: string;
  energy_level: number;
  notes: string | null;
  context: any;
  created_at: string;
}

interface PatternInsight {
  pattern: string;
  description: string;
  recommendation: string;
}

interface EnergyProfile {
  peakTime: string;
  lowTime: string;
  avgEnergy: number;
  travelStyle: string;
}

interface PatternAnalysis {
  insights: PatternInsight[];
  energyProfile: EnergyProfile;
  personalizedTips: string[];
  summary: string;
}

const moodConfig: Record<string, { emoji: string; color: string; icon: React.ElementType }> = {
  energetic: { emoji: "⚡", color: "from-yellow-400 to-orange-500", icon: Zap },
  happy: { emoji: "😊", color: "from-green-400 to-emerald-500", icon: Smile },
  relaxed: { emoji: "😌", color: "from-blue-400 to-cyan-500", icon: Sunset },
  neutral: { emoji: "😐", color: "from-gray-400 to-slate-500", icon: Meh },
  tired: { emoji: "😴", color: "from-purple-400 to-indigo-500", icon: BatteryLow },
  stressed: { emoji: "😤", color: "from-red-400 to-rose-500", icon: Frown },
};

export default function MoodEnergy() {
  const [checkins, setCheckins] = useState<MoodCheckin[]>([]);
  const [analysis, setAnalysis] = useState<PatternAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id) return;
    const fetchCheckins = async () => {
      const { data } = await supabase
        .from("mood_checkins")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      setCheckins((data as MoodCheckin[]) || []);
      setLoading(false);
    };
    fetchCheckins();
  }, [user?.id]);

  const analyzePatterns = async () => {
    if (checkins.length < 3) {
      toast.error("Need at least 3 check-ins to analyze patterns");
      return;
    }
    setAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-mood-companion", {
        body: {
          action: "analyze_patterns",
          moodHistory: checkins.map(c => ({
            mood: c.mood,
            energy: c.energy_level,
            time: c.created_at,
            notes: c.notes,
            context: c.context,
          })),
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAnalysis(data.result);
    } catch (e: any) {
      toast.error(e.message || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  // Compute stats
  const moodCounts = checkins.reduce((acc, c) => {
    acc[c.mood] = (acc[c.mood] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const avgEnergy = checkins.length > 0
    ? (checkins.reduce((sum, c) => sum + c.energy_level, 0) / checkins.length).toFixed(1)
    : "0";

  const topMood = Object.entries(moodCounts).sort(([, a], [, b]) => b - a)[0];
  const todayCheckins = checkins.filter(c => startOfDay(new Date(c.created_at)).getTime() === startOfDay(new Date()).getTime());
  const weekCheckins = checkins.filter(c => new Date(c.created_at) > subDays(new Date(), 7));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-display font-bold flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Brain className="w-5 h-5 text-primary-foreground" />
          </div>
          Mood & Energy Engine
        </h1>
        <p className="text-muted-foreground mt-1">
          Track your mood, understand your patterns, and let Aero adapt your journey
        </p>
      </motion.div>

      {/* Stats Grid */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-3"
      >
        <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/10">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">{checkins.length}</p>
            <p className="text-xs text-muted-foreground">Total Check-ins</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-yellow-500/5 to-orange-500/5 border-yellow-500/10">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">⚡ {avgEnergy}</p>
            <p className="text-xs text-muted-foreground">Avg Energy</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-500/5 to-emerald-500/5 border-green-500/10">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">{topMood ? moodConfig[topMood[0]]?.emoji || "😐" : "—"}</p>
            <p className="text-xs text-muted-foreground">Top Mood</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500/5 to-cyan-500/5 border-blue-500/10">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">{todayCheckins.length}</p>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* AI Analysis */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              AI Pattern Analysis
            </CardTitle>
            <Button onClick={analyzePatterns} disabled={analyzing || checkins.length < 3} size="sm" className="rounded-xl">
              {analyzing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <TrendingUp className="w-4 h-4 mr-2" />}
              {analyzing ? "Analyzing..." : "Analyze Patterns"}
            </Button>
          </CardHeader>
          <CardContent>
            {analysis ? (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed">{analysis.summary}</p>

                {analysis.energyProfile && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    <div className="bg-muted/30 rounded-xl p-3 text-center">
                      <p className="text-xs text-muted-foreground">Peak Energy</p>
                      <p className="text-sm font-semibold">{analysis.energyProfile.peakTime}</p>
                    </div>
                    <div className="bg-muted/30 rounded-xl p-3 text-center">
                      <p className="text-xs text-muted-foreground">Low Energy</p>
                      <p className="text-sm font-semibold">{analysis.energyProfile.lowTime}</p>
                    </div>
                    <div className="bg-muted/30 rounded-xl p-3 text-center">
                      <p className="text-xs text-muted-foreground">Avg Energy</p>
                      <p className="text-sm font-semibold">{analysis.energyProfile.avgEnergy}/10</p>
                    </div>
                    <div className="bg-muted/30 rounded-xl p-3 text-center">
                      <p className="text-xs text-muted-foreground">Travel Style</p>
                      <p className="text-sm font-semibold">{analysis.energyProfile.travelStyle}</p>
                    </div>
                  </div>
                )}

                {analysis.insights?.map((insight, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                    className="bg-muted/20 rounded-xl p-4 border border-border/50"
                  >
                    <p className="text-sm font-semibold">{insight.pattern}</p>
                    <p className="text-xs text-muted-foreground mt-1">{insight.description}</p>
                    <p className="text-xs text-primary mt-2 font-medium">💡 {insight.recommendation}</p>
                  </motion.div>
                ))}

                {analysis.personalizedTips?.length > 0 && (
                  <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-xl p-4 border border-primary/10">
                    <p className="text-sm font-semibold mb-2">🌟 Personalized Tips</p>
                    <ul className="space-y-1">
                      {analysis.personalizedTips.map((tip, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                          <span className="text-primary mt-0.5">•</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <BarChart3 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  {checkins.length < 3
                    ? `Need ${3 - checkins.length} more check-ins to analyze patterns. Use the Aero companion widget to check in!`
                    : "Click 'Analyze Patterns' to discover your travel personality"
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Check-ins */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Recent Check-ins
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : checkins.length === 0 ? (
              <div className="text-center py-8">
                <Smile className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No check-ins yet. Use the floating Aero companion to get started!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {checkins.slice(0, 15).map((checkin, i) => {
                  const config = moodConfig[checkin.mood] || moodConfig.neutral;
                  return (
                    <motion.div
                      key={checkin.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/20 border border-border/30 hover:border-primary/20 transition-colors"
                    >
                      <div className={cn("w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center text-white text-lg shrink-0", config.color)}>
                        {config.emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium capitalize">{checkin.mood}</p>
                          <span className="text-xs text-muted-foreground">⚡ {checkin.energy_level}/10</span>
                        </div>
                        {checkin.notes && <p className="text-xs text-muted-foreground truncate">{checkin.notes}</p>}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(checkin.created_at), "MMM d, h:mm a")}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
