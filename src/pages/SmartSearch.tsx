import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Sparkles, MapPin, Star, ArrowRight, Loader2, Tag, Compass } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";

interface SearchResult {
  interpretation: string;
  services: any[];
  posts: any[];
  ai_suggestions: { title: string; description: string; type: string; tags?: string[] }[];
  filters_detected?: { price_range?: string; location?: string; category?: string; mood?: string };
}

const exampleQueries = [
  "Cheap beach stays under $100 in Southeast Asia",
  "Romantic sunset experiences",
  "Family-friendly adventure tours",
  "Luxury spa retreats for couples",
  "Hidden gems near mountains",
  "Cultural food tours in Europe",
];

export default function SmartSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult | null>(null);
  const { toast } = useToast();

  const handleSearch = async (searchQuery?: string) => {
    const q = searchQuery || query;
    if (!q.trim()) return;
    setQuery(q);
    setLoading(true);
    setResults(null);

    try {
      const { data, error } = await supabase.functions.invoke("ai-smart-search", {
        body: { query: q },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResults(data);
    } catch (e: any) {
      toast({ title: "Search failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const getFirstImage = (images: unknown): string | null => {
    if (Array.isArray(images) && images.length > 0 && typeof images[0] === "string") return images[0];
    return null;
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-24 pb-16 px-6">
          <div className="max-w-4xl mx-auto">
            {/* Hero */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
                <Sparkles className="w-4 h-4" />
                <span className="text-sm font-medium">AI-Powered Search</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
                Search like you <span className="text-primary">think</span>
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Describe what you're looking for in plain language. Our AI understands context, mood, and budget.
              </p>
            </motion.div>

            {/* Search bar */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="relative mb-8">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    placeholder="e.g. 'quiet beachfront villa for a couple, under $200/night'"
                    className="pl-12 h-14 text-base rounded-xl border-2 border-primary/20 focus-visible:border-primary"
                  />
                </div>
                <Button onClick={() => handleSearch()} disabled={loading} size="lg" className="h-14 px-8 rounded-xl">
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Search"}
                </Button>
              </div>
            </motion.div>

            {/* Example queries */}
            {!results && !loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-12">
                <p className="text-sm text-muted-foreground mb-3">Try searching for:</p>
                <div className="flex flex-wrap gap-2">
                  {exampleQueries.map((eq) => (
                    <button key={eq} onClick={() => handleSearch(eq)} className="px-4 py-2 rounded-full border border-border bg-card hover:bg-primary/5 hover:border-primary/30 transition-all text-sm text-muted-foreground hover:text-foreground">
                      {eq}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center gap-4 py-16">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
                <p className="text-muted-foreground">Understanding your request...</p>
              </div>
            )}

            {/* Results */}
            <AnimatePresence>
              {results && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
                  {/* Interpretation */}
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/10">
                    <Sparkles className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-primary">AI understood:</p>
                      <p className="text-sm text-muted-foreground">{results.interpretation}</p>
                      {results.filters_detected && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {results.filters_detected.price_range && <Badge variant="outline">💰 {results.filters_detected.price_range}</Badge>}
                          {results.filters_detected.location && <Badge variant="outline">📍 {results.filters_detected.location}</Badge>}
                          {results.filters_detected.category && <Badge variant="outline">🏷️ {results.filters_detected.category}</Badge>}
                          {results.filters_detected.mood && <Badge variant="outline">✨ {results.filters_detected.mood}</Badge>}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Matched Services */}
                  {results.services?.length > 0 && (
                    <div>
                      <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-primary" /> Matching Services
                      </h2>
                      <div className="grid gap-4 md:grid-cols-2">
                        {results.services.map((s: any) => (
                          <Link key={s.id} to={`/services/${s.id}`}>
                            <Card className="hover:shadow-md transition-all hover:border-primary/30 overflow-hidden group">
                              {getFirstImage(s.images) && (
                                <div className="h-40 overflow-hidden">
                                  <img src={getFirstImage(s.images)!} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                </div>
                              )}
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between">
                                  <div>
                                    <h3 className="font-semibold line-clamp-1">{s.title}</h3>
                                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{s.short_description}</p>
                                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                                      {s.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{s.location}</span>}
                                      {s.average_rating > 0 && <span className="flex items-center gap-1"><Star className="w-3 h-3 fill-secondary text-secondary" />{s.average_rating?.toFixed(1)}</span>}
                                    </div>
                                  </div>
                                  <span className="font-bold text-primary whitespace-nowrap">{s.currency === "USD" ? "$" : s.currency}{s.base_price}</span>
                                </div>
                              </CardContent>
                            </Card>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI Suggestions */}
                  {results.ai_suggestions?.length > 0 && (
                    <div>
                      <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Compass className="w-5 h-5 text-secondary" /> AI Suggestions
                      </h2>
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {results.ai_suggestions.map((s, i) => (
                          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                            <Card className="h-full border-dashed hover:border-secondary/50 transition-colors">
                              <CardContent className="p-4">
                                <Badge variant="secondary" className="mb-2 text-xs">{s.type}</Badge>
                                <h3 className="font-semibold mb-1">{s.title}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-3">{s.description}</p>
                                {s.tags && (
                                  <div className="flex flex-wrap gap-1 mt-3">
                                    {s.tags.map((t, j) => <Badge key={j} variant="outline" className="text-xs">{t}</Badge>)}
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Community Posts */}
                  {results.posts?.length > 0 && (
                    <div>
                      <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Tag className="w-5 h-5 text-accent" /> Community Mentions
                      </h2>
                      <div className="space-y-3">
                        {results.posts.map((p: any) => (
                          <Card key={p.id} className="hover:border-accent/30 transition-colors">
                            <CardContent className="p-4">
                              <p className="text-sm line-clamp-2">{p.content}</p>
                              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                                {p.location && <span>📍 {p.location}</span>}
                                <span>❤️ {p.likes_count} likes</span>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.services?.length === 0 && results.ai_suggestions?.length === 0 && (
                    <div className="text-center py-12">
                      <p className="text-muted-foreground">No results found. Try a different query!</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
