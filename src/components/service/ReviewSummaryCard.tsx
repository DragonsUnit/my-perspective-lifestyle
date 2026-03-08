import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ThumbsUp, ThumbsDown, TrendingUp, Sparkles, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface ReviewSummary {
  overall_rating: number;
  summary: string;
  pros: string[];
  cons: string[];
  best_for: string[];
  trending_sentiment: string;
  key_phrases?: string[];
}

export default function ReviewSummaryCard({ serviceId, businessName, reviews }: { serviceId: string; businessName: string; reviews: any[] }) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const fetchSummary = async () => {
    if (reviews.length === 0) return;
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await supabase.functions.invoke("ai-review-summarizer", {
        body: { reviews, business_name: businessName },
      });
      if (err) throw err;
      if (data?.error) throw new Error(data.error);
      setSummary(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  if (reviews.length < 2) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-secondary" />
          <h3 className="text-lg font-semibold">AI Review Summary</h3>
        </div>
        {!summary && !loading && (
          <Button variant="outline" size="sm" onClick={fetchSummary} className="gap-2 text-xs">
            <Sparkles className="w-3 h-3" /> Generate Summary
          </Button>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Analyzing {reviews.length} reviews...
        </div>
      )}

      {error && <p className="text-sm text-destructive">Failed to generate summary. Try again later.</p>}

      {summary && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-secondary/20 bg-gradient-to-br from-secondary/5 to-transparent">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="text-3xl font-bold text-primary">{summary.overall_rating?.toFixed(1)}</div>
                <Badge variant={summary.trending_sentiment === "positive" ? "default" : summary.trending_sentiment === "negative" ? "destructive" : "secondary"} className="gap-1">
                  <TrendingUp className="w-3 h-3" /> {summary.trending_sentiment}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{summary.summary}</p>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-primary flex items-center gap-1 mb-2"><ThumbsUp className="w-3 h-3" /> Pros</p>
                  <ul className="space-y-1">
                    {summary.pros.slice(0, 4).map((p, i) => <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5"><span className="text-primary mt-0.5">✓</span>{p}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-medium text-destructive flex items-center gap-1 mb-2"><ThumbsDown className="w-3 h-3" /> Cons</p>
                  <ul className="space-y-1">
                    {summary.cons.slice(0, 4).map((c, i) => <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5"><span className="text-destructive mt-0.5">✗</span>{c}</li>)}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <span className="text-xs font-medium mr-1">Best for:</span>
                {summary.best_for.map((b, i) => <Badge key={i} variant="secondary" className="text-xs">{b}</Badge>)}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
