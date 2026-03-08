import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, Users, Sparkles, ArrowUp, ArrowDown, Minus, Calendar, RefreshCw } from "lucide-react";

interface ContextType { user: any; profile: any; }

interface Prediction {
  id: string;
  customer_name: string;
  customer_email: string | null;
  arrival_date: string;
  predicted_mood: string;
  predicted_energy: number;
  confidence_score: number;
  factors: { factor: string; impact: string; weight: number }[];
  suggested_welcome: string | null;
  status: string;
  created_at: string;
}

const moodConfig: Record<string, { emoji: string; color: string }> = {
  excited: { emoji: "🤩", color: "text-amber-500" },
  tired: { emoji: "😴", color: "text-blue-400" },
  stressed: { emoji: "😰", color: "text-red-400" },
  relaxed: { emoji: "😌", color: "text-green-500" },
  neutral: { emoji: "😐", color: "text-muted-foreground" },
  anxious: { emoji: "😟", color: "text-orange-400" },
  adventurous: { emoji: "🏔️", color: "text-teal-500" },
};

export default function GuestMoodPredictor() {
  const { profile } = useOutletContext<ContextType>();
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [form, setForm] = useState({ customerName: "", customerEmail: "", arrivalDate: "", flightDuration: "" });

  useEffect(() => {
    if (profile?.id) fetchPredictions();
  }, [profile?.id]);

  const fetchPredictions = async () => {
    setIsLoading(true);
    const { data } = await supabase
      .from("guest_mood_predictions")
      .select("*")
      .eq("business_id", profile.id)
      .order("arrival_date", { ascending: true });
    if (data) setPredictions(data as unknown as Prediction[]);
    setIsLoading(false);
  };

  const handlePredict = async () => {
    if (!form.customerName || !form.arrivalDate) {
      toast.error("Please enter guest name and arrival date");
      return;
    }
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-guest-mood-predictor", {
        body: {
          businessId: profile.id,
          customerName: form.customerName,
          customerEmail: form.customerEmail || null,
          arrivalDate: form.arrivalDate,
          flightDuration: form.flightDuration ? parseFloat(form.flightDuration) : null,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("Guest mood prediction generated!");
      setForm({ customerName: "", customerEmail: "", arrivalDate: "", flightDuration: "" });
      fetchPredictions();
    } catch (err: any) {
      toast.error(err.message || "Prediction failed");
    } finally {
      setIsGenerating(false);
    }
  };

  const upcoming = predictions.filter(p => p.status === "upcoming");
  const avgEnergy = upcoming.length ? Math.round(upcoming.reduce((s, p) => s + p.predicted_energy, 0) / upcoming.length) : 0;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Brain className="h-7 w-7 text-primary" /> Guest Arrival Mood Predictor
        </h1>
        <p className="text-muted-foreground">AI-powered mood & energy predictions for incoming guests</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Upcoming Guests", value: upcoming.length, icon: Users },
          { label: "Avg Energy", value: `${avgEnergy}%`, icon: Sparkles },
          { label: "Predictions Made", value: predictions.length, icon: Brain },
          { label: "Avg Confidence", value: `${upcoming.length ? Math.round(upcoming.reduce((s, p) => s + p.confidence_score * 100, 0) / upcoming.length) : 0}%`, icon: RefreshCw },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="text-xl font-bold">{stat.value}</p>
                  </div>
                  <stat.icon className="h-8 w-8 text-primary opacity-60" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* New Prediction Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Generate Prediction</CardTitle>
          <CardDescription>Enter guest details to predict their arrival mood</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input placeholder="Guest name *" value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))} />
            <Input placeholder="Email (optional)" value={form.customerEmail} onChange={e => setForm(f => ({ ...f, customerEmail: e.target.value }))} />
            <Input type="date" value={form.arrivalDate} onChange={e => setForm(f => ({ ...f, arrivalDate: e.target.value }))} />
            <Input placeholder="Flight hours (optional)" type="number" value={form.flightDuration} onChange={e => setForm(f => ({ ...f, flightDuration: e.target.value }))} />
          </div>
          <Button onClick={handlePredict} disabled={isGenerating} className="mt-4">
            {isGenerating ? <><RefreshCw className="h-4 w-4 animate-spin mr-2" /> Predicting...</> : <><Brain className="h-4 w-4 mr-2" /> Predict Mood</>}
          </Button>
        </CardContent>
      </Card>

      {/* Predictions List */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Upcoming Guest Predictions</h2>
        {isLoading ? (
          <div className="grid gap-4">{[1, 2, 3].map(i => <Card key={i}><CardContent className="h-32 animate-pulse bg-muted rounded" /></Card>)}</div>
        ) : upcoming.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">No upcoming predictions yet. Generate one above!</CardContent></Card>
        ) : (
          <div className="grid gap-4">
            {upcoming.map((pred, i) => {
              const mood = moodConfig[pred.predicted_mood] || moodConfig.neutral;
              return (
                <motion.div key={pred.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex flex-col md:flex-row md:items-center gap-4">
                        <div className="flex items-center gap-3 flex-1">
                          <span className="text-3xl">{mood.emoji}</span>
                          <div>
                            <p className="font-semibold">{pred.customer_name}</p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {new Date(pred.arrival_date).toLocaleDateString()}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-6">
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Mood</p>
                            <Badge variant="outline" className={mood.color}>{pred.predicted_mood}</Badge>
                          </div>
                          <div className="text-center min-w-[80px]">
                            <p className="text-xs text-muted-foreground">Energy</p>
                            <Progress value={pred.predicted_energy} className="h-2 mt-1" />
                            <p className="text-xs mt-1">{pred.predicted_energy}%</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-muted-foreground">Confidence</p>
                            <p className="font-medium">{Math.round(pred.confidence_score * 100)}%</p>
                          </div>
                        </div>
                      </div>

                      {/* Factors */}
                      {pred.factors?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {pred.factors.map((f, fi) => (
                            <Badge key={fi} variant="secondary" className="text-xs">
                              {f.impact === "positive" ? <ArrowUp className="h-3 w-3 mr-1 text-green-500" /> : f.impact === "negative" ? <ArrowDown className="h-3 w-3 mr-1 text-red-500" /> : <Minus className="h-3 w-3 mr-1" />}
                              {f.factor}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* Welcome Suggestion */}
                      {pred.suggested_welcome && (
                        <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                          <p className="text-xs font-medium text-primary mb-1">💡 Suggested Welcome Ritual</p>
                          <p className="text-sm">{pred.suggested_welcome}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
