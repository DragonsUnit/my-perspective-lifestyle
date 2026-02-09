import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Handshake, Search, Loader2, Star, MapPin, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

interface BusinessMatch {
  service_id?: string;
  business_name: string;
  service_title: string;
  match_score: number;
  match_reason: string;
  price_range?: string;
  highlights?: string[];
}

export default function BusinessMatchmaker() {
  const [location, setLocation] = useState("");
  const [need, setNeed] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ matches: BusinessMatch[]; suggestion: string } | null>(null);
  const { toast } = useToast();

  const handleMatch = async () => {
    if (!location.trim() || !need.trim()) {
      toast({ title: "Fill in location and what you need", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      // Fetch available services to provide context
      const { data: services } = await supabase
        .from("business_services")
        .select("id, title, category, base_price, location, short_description, average_rating")
        .eq("status", "active")
        .limit(20);

      const { data, error } = await supabase.functions.invoke("ai-business-match", {
        body: { location, need, budget: "Medium", group_size: 1, services: services || [] },
      });
      if (error) throw error;
      setResults(data);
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
          <Handshake className="w-6 h-6 text-primary" /> AI Business Matchmaker
        </h2>
        <p className="text-muted-foreground text-sm mt-1">Instantly find the best local services for your needs</p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <Input placeholder="Your location (e.g., Kyoto, Japan)" value={location} onChange={e => setLocation(e.target.value)} />
          <Input placeholder="What do you need? (e.g., Airport transfer for 4 people)" value={need} onChange={e => setNeed(e.target.value)} />
          <Button onClick={handleMatch} disabled={loading} className="w-full">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
            Find Best Matches
          </Button>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-4">
          {results.suggestion && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-4">
                <p className="text-sm text-muted-foreground">{results.suggestion}</p>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {results.matches.map((match, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{match.service_title}</h3>
                          {match.price_range && <Badge variant="outline">{match.price_range}</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{match.business_name}</p>
                        <p className="text-sm">{match.match_reason}</p>
                        {match.highlights && match.highlights.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {match.highlights.map((h, j) => <Badge key={j} variant="secondary" className="text-xs">{h}</Badge>)}
                          </div>
                        )}
                      </div>
                      <div className="text-center shrink-0">
                        <div className="text-2xl font-bold text-primary">{Math.round(match.match_score)}%</div>
                        <Progress value={match.match_score} className="w-16 h-1.5 mt-1" />
                        <p className="text-xs text-muted-foreground mt-1">Match</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
