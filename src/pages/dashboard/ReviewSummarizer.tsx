import { useState } from "react";
import { motion } from "framer-motion";
import { MessageSquareText, Loader2, ThumbsUp, ThumbsDown, TrendingUp, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ReviewSummary {
  overall_rating: number;
  total_reviews?: number;
  summary: string;
  pros: string[];
  cons: string[];
  best_for: string[];
  not_ideal_for?: string[];
  trending_sentiment: string;
  key_phrases?: string[];
}

export default function ReviewSummarizer() {
  const [businessId, setBusinessId] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const { toast } = useToast();

  const handleSummarize = async () => {
    setLoading(true);
    try {
      // Fetch reviews for the business
      const query = supabase.from("business_reviews").select("rating, title, content, customer_name, created_at").limit(50);
      if (businessId.trim()) {
        query.eq("business_id", businessId);
      }
      const { data: reviews, error: fetchError } = await query;
      if (fetchError) throw fetchError;

      if (!reviews || reviews.length === 0) {
        toast({ title: "No reviews found", description: "Try a different business or enter a business ID", variant: "destructive" });
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke("ai-review-summarizer", {
        body: { reviews, business_name: "Selected Business" },
      });
      if (error) throw error;
      setSummary(data);
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold flex items-center gap-2">
          <MessageSquareText className="w-6 h-6 text-primary" /> AI Review Summarizer
        </h2>
        <p className="text-muted-foreground text-sm mt-1">Get clear insights from hundreds of reviews in seconds</p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <Input placeholder="Business ID (optional - leave empty for all reviews)" value={businessId} onChange={e => setBusinessId(e.target.value)} />
          <Button onClick={handleSummarize} disabled={loading} className="w-full">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
            Summarize Reviews
          </Button>
        </CardContent>
      </Card>

      {summary && (
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="text-4xl font-bold text-primary">{summary.overall_rating?.toFixed(1)}</div>
                <div>
                  <Badge variant={summary.trending_sentiment === "positive" ? "default" : summary.trending_sentiment === "negative" ? "destructive" : "secondary"}>
                    <TrendingUp className="w-3 h-3 mr-1" /> {summary.trending_sentiment}
                  </Badge>
                  {summary.total_reviews && <p className="text-sm text-muted-foreground mt-1">Based on {summary.total_reviews} reviews</p>}
                </div>
              </div>
              <p className="text-sm">{summary.summary}</p>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-green-500/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><ThumbsUp className="w-4 h-4 text-green-500" /> Pros</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1">
                  {summary.pros.map((p, i) => <li key={i} className="text-sm flex items-start gap-2"><span className="text-green-500 mt-0.5">✓</span> {p}</li>)}
                </ul>
              </CardContent>
            </Card>

            <Card className="border-red-500/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><ThumbsDown className="w-4 h-4 text-red-500" /> Cons</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1">
                  {summary.cons.map((c, i) => <li key={i} className="text-sm flex items-start gap-2"><span className="text-red-500 mt-0.5">✗</span> {c}</li>)}
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="pt-4">
              <div className="flex flex-wrap gap-2">
                <p className="text-sm font-medium mr-2">Best for:</p>
                {summary.best_for.map((b, i) => <Badge key={i} variant="secondary">{b}</Badge>)}
              </div>
              {summary.key_phrases && summary.key_phrases.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  <p className="text-sm font-medium mr-2">Key themes:</p>
                  {summary.key_phrases.map((k, i) => <Badge key={i} variant="outline" className="text-xs">{k}</Badge>)}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </motion.div>
  );
}
