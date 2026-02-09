import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, MapPin, Search, Loader2, Sparkles, Clock, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const INTEREST_OPTIONS = ["Music", "Art", "Food", "Sports", "Culture", "Nightlife", "Markets", "Festivals", "Nature", "History"];

interface LocalEvent {
  name: string;
  type: string;
  date: string;
  time?: string;
  venue: string;
  description: string;
  price?: string;
  category?: string;
  highlight?: string;
  insider_tip?: string;
}

export default function EventRadar() {
  const [location, setLocation] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ events: LocalEvent[]; cultural_context: string } | null>(null);
  const { toast } = useToast();

  const toggleInterest = (i: string) => {
    setInterests(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]);
  };

  const handleSearch = async () => {
    if (!location.trim()) {
      toast({ title: "Enter a location", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-event-radar", {
        body: { location, interests, date_range: "This week" },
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
          <CalendarDays className="w-6 h-6 text-primary" /> Local Event & Festival Radar
        </h2>
        <p className="text-muted-foreground text-sm mt-1">Discover nearby events, festivals, and cultural happenings</p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex gap-3">
            <Input placeholder="Where are you? (e.g., Bali, Indonesia)" value={location} onChange={e => setLocation(e.target.value)} className="flex-1" />
            <Button onClick={handleSearch} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span className="ml-2">Discover</span>
            </Button>
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Your Interests</p>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map(i => (
                <Badge key={i} variant={interests.includes(i) ? "default" : "outline"} className="cursor-pointer" onClick={() => toggleInterest(i)}>
                  {i}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-4">
          {results.cultural_context && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-4">
                <p className="text-sm font-semibold flex items-center gap-2 mb-2"><Sparkles className="w-4 h-4 text-primary" /> Cultural Context</p>
                <p className="text-sm text-muted-foreground">{results.cultural_context}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {results.events.map((event, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start gap-2">
                      <CardTitle className="text-base">{event.name}</CardTitle>
                      {event.category && <Badge variant="secondary" className="text-xs shrink-0">{event.category}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{event.type}</p>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm">{event.description}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarDays className="w-3.5 h-3.5" /> {event.date} {event.time && `· ${event.time}`}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" /> {event.venue}
                    </div>
                    {event.price && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Ticket className="w-3.5 h-3.5" /> {event.price}
                      </div>
                    )}
                    {event.highlight && <p className="text-xs font-medium text-primary">✨ {event.highlight}</p>}
                    {event.insider_tip && <p className="text-xs text-muted-foreground italic">💡 {event.insider_tip}</p>}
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
