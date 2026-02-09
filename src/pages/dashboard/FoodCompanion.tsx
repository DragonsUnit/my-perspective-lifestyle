import { useState } from "react";
import { motion } from "framer-motion";
import { UtensilsCrossed, AlertTriangle, Leaf, Search, Loader2, Star, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const DIETARY_OPTIONS = ["Vegetarian", "Vegan", "Halal", "Kosher", "Gluten-Free", "Keto", "Paleo"];
const ALLERGY_OPTIONS = ["Peanuts", "Tree Nuts", "Dairy", "Eggs", "Shellfish", "Soy", "Wheat", "Fish"];
const BUDGET_OPTIONS = ["Budget", "Medium", "Premium", "Luxury"];

interface FoodRecommendation {
  name: string;
  restaurant: string;
  cuisine: string;
  description: string;
  price_range: string;
  safety_score: number;
  allergen_warning?: string;
  dietary_match?: string[];
  local_tip?: string;
}

export default function FoodCompanion() {
  const [location, setLocation] = useState("");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [dietary, setDietary] = useState<string[]>([]);
  const [budget, setBudget] = useState("Medium");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ recommendations: FoodRecommendation[]; safety_tips: string[]; local_etiquette: string } | null>(null);
  const { toast } = useToast();

  const toggleItem = (item: string, list: string[], setter: (v: string[]) => void) => {
    setter(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const handleSearch = async () => {
    if (!location.trim()) {
      toast({ title: "Enter a location", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-food-companion", {
        body: { location, allergies, dietary_preferences: dietary, budget, meal_type: "Any" },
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
          <UtensilsCrossed className="w-6 h-6 text-primary" /> AI Food & Diet Companion
        </h2>
        <p className="text-muted-foreground text-sm mt-1">Personalized food recommendations based on your dietary needs</p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex gap-3">
            <Input placeholder="Where are you? (e.g., Bangkok, Thailand)" value={location} onChange={e => setLocation(e.target.value)} className="flex-1" />
            <Button onClick={handleSearch} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span className="ml-2">Find Food</span>
            </Button>
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Allergies</p>
            <div className="flex flex-wrap gap-2">
              {ALLERGY_OPTIONS.map(a => (
                <Badge key={a} variant={allergies.includes(a) ? "destructive" : "outline"} className="cursor-pointer" onClick={() => toggleItem(a, allergies, setAllergies)}>
                  {a}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Dietary Preferences</p>
            <div className="flex flex-wrap gap-2">
              {DIETARY_OPTIONS.map(d => (
                <Badge key={d} variant={dietary.includes(d) ? "default" : "outline"} className="cursor-pointer" onClick={() => toggleItem(d, dietary, setDietary)}>
                  {d}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Budget</p>
            <div className="flex gap-2">
              {BUDGET_OPTIONS.map(b => (
                <Badge key={b} variant={budget === b ? "default" : "outline"} className="cursor-pointer" onClick={() => setBudget(b)}>
                  {b}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-4">
          {results.safety_tips.length > 0 && (
            <Card className="border-amber-500/30 bg-amber-500/5">
              <CardContent className="pt-4">
                <p className="text-sm font-semibold flex items-center gap-2 mb-2"><AlertTriangle className="w-4 h-4 text-amber-500" /> Safety Tips</p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {results.safety_tips.map((tip, i) => <li key={i}>• {tip}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}

          {results.local_etiquette && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-4">
                <p className="text-sm font-semibold flex items-center gap-2 mb-2"><Leaf className="w-4 h-4 text-primary" /> Local Etiquette</p>
                <p className="text-sm text-muted-foreground">{results.local_etiquette}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {results.recommendations.map((rec, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg">{rec.name}</CardTitle>
                      <Badge variant="secondary">{rec.price_range}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{rec.restaurant} · {rec.cuisine}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm">{rec.description}</p>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Safety: {rec.safety_score}/10</span>
                    </div>
                    {rec.allergen_warning && rec.allergen_warning !== "None" && (
                      <div className="flex items-center gap-2 text-amber-600">
                        <AlertTriangle className="w-4 h-4" />
                        <span className="text-xs">{rec.allergen_warning}</span>
                      </div>
                    )}
                    {rec.dietary_match && rec.dietary_match.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {rec.dietary_match.map((d, j) => <Badge key={j} variant="outline" className="text-xs">{d}</Badge>)}
                      </div>
                    )}
                    {rec.local_tip && <p className="text-xs text-muted-foreground italic">💡 {rec.local_tip}</p>}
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
