import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UtensilsCrossed, Search, MapPin, Star, Clock, Flame, Heart,
  Sparkles, Filter, ChevronRight, Bike, ShoppingBag, Zap, Leaf, TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Header } from "@/components/Header";

const MOOD_OPTIONS = [
  { emoji: "😌", label: "Comfort Food", mood: "comfort", color: "bg-amber-500/10 text-amber-700 border-amber-300" },
  { emoji: "⚡", label: "Energy Boost", mood: "energizing", color: "bg-green-500/10 text-green-700 border-green-300" },
  { emoji: "🌶️", label: "Adventurous", mood: "adventurous", color: "bg-red-500/10 text-red-700 border-red-300" },
  { emoji: "🥗", label: "Light & Healthy", mood: "healthy", color: "bg-emerald-500/10 text-emerald-700 border-emerald-300" },
  { emoji: "🎉", label: "Celebration", mood: "celebration", color: "bg-purple-500/10 text-purple-700 border-purple-300" },
  { emoji: "😴", label: "Quick & Easy", mood: "quick", color: "bg-blue-500/10 text-blue-700 border-blue-300" },
];

const CUISINE_FILTERS = ["All", "Local", "Asian", "Italian", "Mexican", "Indian", "Mediterranean", "Street Food"];

interface Restaurant {
  id: string;
  name: string;
  description: string;
  cuisine_type: string[];
  cover_image: string | null;
  address: string | null;
  city: string | null;
  average_rating: number;
  total_reviews: number;
  total_orders: number;
  delivery_available: boolean;
  pickup_available: boolean;
  delivery_fee: number;
  avg_prep_time_minutes: number;
  is_featured: boolean;
  is_hidden_gem: boolean;
  tags: string[];
}

export default function FoodHub() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [selectedCuisine, setSelectedCuisine] = useState("All");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiRecommendations, setAiRecommendations] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    const { data, error } = await supabase
      .from("food_restaurants")
      .select("*")
      .eq("status", "active")
      .order("is_featured", { ascending: false })
      .order("average_rating", { ascending: false });

    if (!error && data) setRestaurants(data as Restaurant[]);
    setLoading(false);
  };

  const handleMoodSelect = async (mood: string) => {
    setSelectedMood(mood === selectedMood ? null : mood);
    if (mood !== selectedMood) {
      setAiLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("ai-food-companion", {
          body: { location: "nearby", dietary_preferences: [], budget: "Medium", meal_type: mood },
        });
        if (!error) setAiRecommendations(data);
      } catch (e) { /* silent */ }
      setAiLoading(false);
    }
  };

  const filtered = restaurants.filter(r => {
    const matchesSearch = !searchQuery || r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.cuisine_type.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCuisine = selectedCuisine === "All" || r.cuisine_type.some(c =>
      c.toLowerCase().includes(selectedCuisine.toLowerCase())
    ) || r.tags.some(t => t.toLowerCase().includes(selectedCuisine.toLowerCase()));
    return matchesSearch && matchesCuisine;
  });

  const featured = filtered.filter(r => r.is_featured);
  const hiddenGems = filtered.filter(r => r.is_hidden_gem);
  const regular = filtered.filter(r => !r.is_featured);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden pt-24 pb-12 px-4">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5" />
        <div className="relative max-w-6xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Badge variant="secondary" className="mb-4 px-4 py-1.5">
              <Sparkles className="w-3 h-3 mr-1" /> AI-Powered Food Discovery
            </Badge>
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              What are you <span className="text-primary">craving</span> today?
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
              Discover local flavors, hidden food gems, and personalized recommendations based on your mood and energy
            </p>
          </motion.div>

          {/* Search Bar */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="max-w-2xl mx-auto mb-8">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search restaurants, cuisines, or dishes..."
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                className="pl-12 pr-4 h-14 text-lg rounded-2xl border-2 border-border focus:border-primary bg-card shadow-lg"
              />
              <Button size="sm" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl">
                <Filter className="w-4 h-4 mr-1" /> Filter
              </Button>
            </div>
          </motion.div>

          {/* Mood Selector */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="flex flex-wrap justify-center gap-3 mb-6">
            {MOOD_OPTIONS.map(m => (
              <button key={m.mood} onClick={() => handleMoodSelect(m.mood)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 transition-all text-sm font-medium ${
                  selectedMood === m.mood ? m.color + " border-current shadow-md scale-105" : "border-border bg-card hover:border-primary/30"
                }`}>
                <span className="text-lg">{m.emoji}</span>
                {m.label}
              </button>
            ))}
          </motion.div>

          {/* Cuisine Tabs */}
          <Tabs value={selectedCuisine} onValueChange={setSelectedCuisine}>
            <TabsList className="bg-card/80 backdrop-blur-sm flex-wrap h-auto gap-1 p-1.5">
              {CUISINE_FILTERS.map(c => (
                <TabsTrigger key={c} value={c} className="rounded-xl text-sm">{c}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </section>

      {/* AI Recommendations */}
      <AnimatePresence>
        {aiRecommendations && selectedMood && (
          <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="max-w-6xl mx-auto px-4 mb-8">
            <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-secondary/5">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold">AI Picks for Your Mood</h3>
                  {aiLoading && <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />}
                </div>
                {aiRecommendations.recommendations?.length > 0 && (
                  <div className="grid gap-3 md:grid-cols-3">
                    {aiRecommendations.recommendations.slice(0, 3).map((rec: any, i: number) => (
                      <div key={i} className="p-4 rounded-xl bg-card border border-border">
                        <p className="font-medium text-sm">{rec.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">{rec.restaurant}</p>
                        <p className="text-xs text-muted-foreground mt-1">{rec.description}</p>
                        {rec.local_tip && (
                          <p className="text-xs text-primary mt-2 italic">💡 {rec.local_tip}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto px-4 pb-16 space-y-10">
        {/* Featured */}
        {featured.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-secondary" />
              <h2 className="text-xl font-bold">Featured Restaurants</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {featured.map(r => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          </section>
        )}

        {/* Hidden Gems */}
        {hiddenGems.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-accent" />
              <h2 className="text-xl font-bold">Hidden Gems</h2>
              <Badge variant="secondary">Local Favorites</Badge>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {hiddenGems.map(r => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          </section>
        )}

        {/* All Restaurants */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">
              {searchQuery || selectedCuisine !== "All" ? "Results" : "All Restaurants"}
              <span className="text-muted-foreground text-sm font-normal ml-2">({filtered.length})</span>
            </h2>
          </div>
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1,2,3].map(i => (
                <div key={i} className="h-64 rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <Card className="p-12 text-center">
              <UtensilsCrossed className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No restaurants found</h3>
              <p className="text-muted-foreground">Try adjusting your search or filters</p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {regular.map(r => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant: r }: { restaurant: Restaurant }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -4 }}>
      <Link to={`/food/restaurant/${r.id}`}>
        <Card className="overflow-hidden group cursor-pointer hover:shadow-xl transition-all border-border/50">
          <div className="relative h-44 bg-gradient-to-br from-primary/10 to-secondary/10">
            {r.cover_image ? (
              <img src={r.cover_image} alt={r.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            ) : (
              <div className="flex items-center justify-center h-full">
                <UtensilsCrossed className="w-12 h-12 text-primary/30" />
              </div>
            )}
            <div className="absolute top-3 left-3 flex gap-2">
              {r.is_hidden_gem && (
                <Badge className="bg-accent text-accent-foreground text-xs shadow-md">✨ Hidden Gem</Badge>
              )}
              {r.is_featured && (
                <Badge className="bg-secondary text-secondary-foreground text-xs shadow-md">🔥 Featured</Badge>
              )}
            </div>
            <button className="absolute top-3 right-3 p-2 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-colors"
              onClick={e => { e.preventDefault(); }}>
              <Heart className="w-4 h-4 text-muted-foreground hover:text-destructive transition-colors" />
            </button>
          </div>
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-semibold group-hover:text-primary transition-colors">{r.name}</h3>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                  <MapPin className="w-3 h-3" />
                  {r.city || r.address || "Location N/A"}
                </div>
              </div>
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10">
                <Star className="w-3.5 h-3.5 text-primary fill-primary" />
                <span className="text-sm font-semibold text-primary">{r.average_rating?.toFixed(1) || "New"}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {r.cuisine_type.slice(0, 3).map((c, i) => (
                <Badge key={i} variant="outline" className="text-xs">{c}</Badge>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {r.avg_prep_time_minutes}min</span>
                {r.delivery_available && (
                  <span className="flex items-center gap-1"><Bike className="w-3 h-3" />
                    {r.delivery_fee > 0 ? `$${r.delivery_fee}` : "Free"} delivery
                  </span>
                )}
              </div>
              <span className="flex items-center gap-1">{r.total_orders} orders</span>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
