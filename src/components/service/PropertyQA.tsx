import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircleQuestion, Loader2, Send, Sparkles, Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

interface QAEntry {
  question: string;
  answer: string;
  confidence: string;
  sources?: string[];
  related_questions?: string[];
}

export default function PropertyQA({ serviceId }: { serviceId: string }) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<QAEntry[]>([]);

  const askQuestion = async (q?: string) => {
    const text = q || question;
    if (!text.trim()) return;
    setLoading(true);
    setQuestion("");

    try {
      const { data, error } = await supabase.functions.invoke("ai-property-qa", {
        body: { question: text, service_id: serviceId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setHistory((prev) => [{ question: text, ...data }, ...prev]);
    } catch {
      setHistory((prev) => [{ question: text, answer: "Sorry, something went wrong. Please try again.", confidence: "low", related_questions: [] }, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  const starterQuestions = [
    "Is this place suitable for families with kids?",
    "What's the cancellation policy?",
    "How far is it from the airport?",
    "What do guests say about cleanliness?",
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MessageCircleQuestion className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold">Ask about this property</h3>
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && askQuestion()}
          placeholder="Ask anything about this listing..."
          disabled={loading}
          className="rounded-xl"
        />
        <Button onClick={() => askQuestion()} disabled={loading || !question.trim()} size="icon" className="rounded-xl shrink-0">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>

      {/* Starter questions */}
      {history.length === 0 && !loading && (
        <div className="flex flex-wrap gap-2">
          {starterQuestions.map((sq) => (
            <button key={sq} onClick={() => askQuestion(sq)} className="px-3 py-1.5 text-xs rounded-full border border-border hover:border-primary/30 hover:bg-primary/5 text-muted-foreground hover:text-foreground transition-all">
              {sq}
            </button>
          ))}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground p-3">
          <Loader2 className="w-4 h-4 animate-spin" />
          Analyzing listing data and reviews...
        </div>
      )}

      {/* Answers */}
      <AnimatePresence>
        {history.map((entry, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardContent className="p-4 space-y-3">
                <p className="text-sm font-medium text-primary">Q: {entry.question}</p>
                <p className="text-sm text-foreground leading-relaxed">{entry.answer}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={entry.confidence === "high" ? "default" : entry.confidence === "medium" ? "secondary" : "outline"} className="text-xs gap-1">
                    <Shield className="w-3 h-3" />
                    {entry.confidence} confidence
                  </Badge>
                  {entry.sources?.map((s, j) => <Badge key={j} variant="outline" className="text-xs">{s}</Badge>)}
                </div>
                {entry.related_questions && entry.related_questions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {entry.related_questions.map((rq, j) => (
                      <button key={j} onClick={() => askQuestion(rq)} className="text-xs text-primary hover:underline">
                        {rq}
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
