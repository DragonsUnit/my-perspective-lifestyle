import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Brain, TrendingUp, TrendingDown, Minus, AlertCircle,
  Smile, Frown, Meh, Zap, MessageSquare, BarChart3,
  Loader2, ChevronRight, ArrowUpRight, ShieldAlert,
  HeartHandshake, RefreshCw, Users, ThumbsUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

interface SentimentAnalysis {
  overallSentiment: string;
  sentimentScore: number;
  confidenceLevel: number;
  detectedEmotions: { emotion: string; intensity: string; source: string }[];
  alerts: { type: string; severity: string; description: string; suggestedAction: string; triggerSource: string }[];
  recommendations: { action: string; priority: string; type: string; details: string }[];
  trendAnalysis: { direction: string; keyFactors: string[] };
  summary: string;
}

const sentimentConfig: Record<string, { icon: any; color: string; bg: string }> = {
  positive: { icon: Smile, color: "text-green-600", bg: "bg-green-500/10" },
  neutral: { icon: Meh, color: "text-yellow-600", bg: "bg-yellow-500/10" },
  negative: { icon: Frown, color: "text-orange-600", bg: "bg-orange-500/10" },
  critical: { icon: AlertCircle, color: "text-red-600", bg: "bg-red-500/10" },
};

const priorityColors: Record<string, string> = {
  low: "bg-green-500/10 text-green-600",
  medium: "bg-yellow-500/10 text-yellow-600",
  high: "bg-orange-500/10 text-orange-600",
  urgent: "bg-red-500/10 text-red-600",
};

const typeIcons: Record<string, any> = {
  proactive_message: MessageSquare,
  alternative_recommendation: RefreshCw,
  safety_guidance: ShieldAlert,
  human_escalation: Users,
  compensation: HeartHandshake,
};

const SentimentEngine = () => {
  const [inputData, setInputData] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<SentimentAnalysis | null>(null);
  const { toast } = useToast();

  const analyzeData = async () => {
    setLoading(true);
    try {
      // Parse user input or use sample data
      let interactions: string[] = [];
      let reviews: string[] = [];
      if (inputData.trim()) {
        interactions = inputData.split("\n").filter(Boolean);
      } else {
        interactions = [
          "Had trouble finding my hotel shuttle",
          "Room was smaller than expected from photos",
          "Breakfast was amazing, loved the local cuisine",
          "Tour guide was late by 40 minutes",
          "The snorkeling trip was absolutely fantastic!",
        ];
        reviews = [
          "3/5 - Hotel was okay but noisy at night",
          "5/5 - Best diving experience ever",
          "2/5 - Transfer service was unreliable",
        ];
      }

      const { data, error } = await supabase.functions.invoke("ai-sentiment-analysis", {
        body: { interactions, reviews, messages: [], bookingHistory: [] },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAnalysis(data.analysis);
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const sentimentInfo = analysis ? sentimentConfig[analysis.overallSentiment] || sentimentConfig.neutral : null;
  const SentimentIcon = sentimentInfo?.icon || Meh;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/25">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Sentiment Engine</h1>
            <p className="text-sm text-muted-foreground">Analyze traveler satisfaction and detect early distress signals</p>
          </div>
        </div>
      </motion.div>

      {/* Input */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-card border border-border rounded-2xl p-6">
        <p className="text-sm text-muted-foreground mb-3">
          Paste traveler interactions, reviews, or messages (one per line). Leave empty for sample analysis.
        </p>
        <Textarea
          placeholder={`Example:\nHad trouble finding the hotel\nTour guide was late by 30 min\nAmazing snorkeling experience!`}
          value={inputData}
          onChange={(e) => setInputData(e.target.value)}
          rows={4}
          className="rounded-xl mb-4"
        />
        <Button onClick={analyzeData} disabled={loading} className="rounded-xl">
          {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Brain className="w-4 h-4 mr-2" />}
          {loading ? "Analyzing Sentiment..." : "Analyze Now"}
        </Button>
      </motion.div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {analysis && (
          <motion.div key="results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            {/* Score Dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Card className="border-2">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${sentimentInfo?.bg}`}>
                    <SentimentIcon className={`w-6 h-6 ${sentimentInfo?.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Sentiment</p>
                    <p className="text-lg font-bold capitalize text-foreground">{analysis.overallSentiment}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <BarChart3 className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Score</p>
                    <p className="text-lg font-bold text-foreground">{analysis.sentimentScore}/100</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/10">
                    <Zap className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Confidence</p>
                    <p className="text-lg font-bold text-foreground">{analysis.confidenceLevel}%</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${analysis.trendAnalysis?.direction === "improving" ? "bg-green-500/10" : analysis.trendAnalysis?.direction === "declining" ? "bg-red-500/10" : "bg-yellow-500/10"}`}>
                    {analysis.trendAnalysis?.direction === "improving" ? <TrendingUp className="w-6 h-6 text-green-600" /> :
                     analysis.trendAnalysis?.direction === "declining" ? <TrendingDown className="w-6 h-6 text-red-600" /> :
                     <Minus className="w-6 h-6 text-yellow-600" />}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Trend</p>
                    <p className="text-lg font-bold capitalize text-foreground">{analysis.trendAnalysis?.direction}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Summary */}
            <Card className="bg-gradient-to-r from-violet-500/5 to-purple-500/5 border-violet-500/20">
              <CardContent className="p-5">
                <p className="text-sm text-foreground leading-relaxed">{analysis.summary}</p>
              </CardContent>
            </Card>

            {/* Alerts */}
            {analysis.alerts?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <AlertCircle className="w-5 h-5 text-orange-500" />
                    Detected Alerts ({analysis.alerts.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {analysis.alerts.map((alert, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="p-4 rounded-xl border border-border bg-muted/30">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={priorityColors[alert.severity]}>{alert.severity}</Badge>
                            <Badge variant="outline" className="text-[10px]">{alert.type.replace(/_/g, " ")}</Badge>
                          </div>
                          <p className="text-sm text-foreground">{alert.description}</p>
                          <p className="text-xs text-muted-foreground mt-1">Source: {alert.triggerSource}</p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </div>
                      <div className="mt-2 p-2 rounded-lg bg-primary/5 border border-primary/10">
                        <p className="text-xs text-primary font-medium">💡 {alert.suggestedAction}</p>
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Recommendations */}
            {analysis.recommendations?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ThumbsUp className="w-5 h-5 text-primary" />
                    AI Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {analysis.recommendations.map((rec, i) => {
                    const TypeIcon = typeIcons[rec.type] || Zap;
                    return (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className="flex items-start gap-3 p-3 rounded-xl bg-muted/50">
                        <div className={`p-2 rounded-lg ${priorityColors[rec.priority]}`}>
                          <TypeIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground text-sm">{rec.action}</p>
                            <Badge className={priorityColors[rec.priority]} variant="outline">{rec.priority}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{rec.details}</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Emotions */}
            {analysis.detectedEmotions?.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Detected Emotions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {analysis.detectedEmotions.map((e, i) => (
                      <Badge key={i} variant="outline" className="px-3 py-1.5 text-sm capitalize">
                        {e.emotion} <span className="ml-1 text-xs text-muted-foreground">({e.intensity})</span>
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty State */}
      {!analysis && !loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="text-center py-16">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center mb-4">
            <Brain className="w-10 h-10 text-violet-500" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Traveler Sentiment Intelligence</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Analyze traveler interactions to detect satisfaction levels, potential issues, and get AI-powered recommendations for proactive support.
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default SentimentEngine;
