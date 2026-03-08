import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useInView, useScroll, useTransform } from "framer-motion";
import {
  UtensilsCrossed, Search, MapPin, Star, Clock, Flame, Heart,
  Sparkles, Filter, ChevronRight, Bike, ShoppingBag, Zap, Leaf, TrendingUp,
  Coffee, Pizza, Salad, Globe, ArrowRight, Crown, Timer, Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";

const MOOD_OPTIONS = [
  { emoji: "😌", label: "Comfort Food", mood: "comfort", color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700" },
  { emoji: "⚡", label: "Energy Boost", mood: "energizing", color: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700" },
  { emoji: "🌶️", label: "Adventurous", mood: "adventurous", color: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-300 dark:border-red-700" },
  { emoji: "🥗", label: "Light & Healthy", mood: "healthy", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700" },
  { emoji: "🎉", label: "Celebration", mood: "celebration", color: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-700" },
  { emoji: "😴", label: "Quick & Easy", mood: "quick", color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-700" },
];

const CUISINE_FILTERS = ["All", "Local", "Asian", "Italian", "Mexican", "Indian", "Mediterranean", "Street Food"];

const STATS = [
  { icon: UtensilsCrossed, value: "500+", label: "Restaurants", color: "text-primary" },
  { icon: Users, value: "50K+", label: "Happy Foodies", color: "text-secondary" },
  { icon: Star, value: "4.8", label: "Avg Rating", color: "text-primary" },
  { icon: Timer, value: "25min", label: "Avg Delivery", color: "text-accent" },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Tell Us Your Mood", description: "Select how you're feeling — craving comfort, adventure, or something light.", icon: Sparkles, color: "from-primary/20 to-primary/5" },
  { step: "02", title: "Get Personalized Picks", description: "Our AI companion curates dishes and restaurants perfectly matched to you.", icon: Zap, color: "from-secondary/20 to-secondary/5" },
  { step: "03", title: "Order & Enjoy", description: "Place your order for delivery or pickup, and track it in real-time.", icon: ShoppingBag, color: "from-accent/20 to-accent/5" },
];

const POPULAR_CATEGORIES = [
  { name: "Pizza", icon: Pizza, gradient: "from-red-500/20 to-orange-500/10" },
  { name: "Coffee", icon: Coffee, gradient: "from-amber-600/20 to-amber-400/10" },
  { name: "Salads", icon: Salad, gradient: "from-green-500/20 to-emerald-400/10" },
  { name: "Street Food", icon: Flame, gradient: "from-orange-500/20 to-red-400/10" },
  { name: "Asian", icon: Globe, gradient: "from-primary/20 to-primary/5" },
  { name: "Healthy", icon: Leaf, gradient: "from-emerald-500/20 to-green-400/10" },
];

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

const stagger = {
  animate: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
};

const scaleUp = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } },
};

function AnimatedSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial="initial"
      animate={inView ? "animate" : "initial"}
      variants={stagger}
      className={className}
    >
      {children}
    </motion.div>
  );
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

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 100]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  useEffect(() => { fetchRestaurants(); }, []);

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

      {/* Hero Section with Parallax */}
      <section ref={heroRef} className="relative overflow-hidden pt-24 pb-16 px-4">
        {/* Animated blobs */}
        <motion.div style={{ y: heroY }} className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-[10%] w-72 h-72 blob blob-primary animate-float" />
          <div className="absolute top-40 right-[15%] w-56 h-56 blob blob-secondary animate-float-delayed" />
          <div className="absolute bottom-10 left-[40%] w-44 h-44 blob blob-accent animate-pulse-glow" />
        </motion.div>
        <div className="absolute inset-0 gradient-mesh opacity-60" />

        <motion.div style={{ opacity: heroOpacity }} className="relative max-w-6xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
            >
              <Badge variant="secondary" className="mb-5 px-5 py-2 text-sm shadow-lg shadow-primary/10">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 animate-bounce-subtle" /> AI-Powered Food Discovery
              </Badge>
            </motion.div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-5 leading-[1.1]">
              What are you{" "}
              <span className="text-gradient relative">
                craving
                <motion.span
                  className="absolute -bottom-1 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-secondary rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.6, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  style={{ originX: 0 }}
                />
              </span>{" "}
              today?
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mb-10"
            >
              Discover local flavors, hidden food gems, and personalized recommendations based on your mood, energy, and cravings
            </motion.p>
          </motion.div>

          {/* Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="max-w-2xl mx-auto mb-10"
          >
            <div className="relative group">
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-primary/20 via-accent/20 to-secondary/20 opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 blur-lg" />
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  placeholder="Search restaurants, cuisines, or dishes..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-14 pr-28 h-16 text-lg rounded-2xl border-2 border-border focus:border-primary bg-card shadow-elevated transition-shadow duration-300 focus:shadow-glow"
                />
                <Button size="sm" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-xl h-11 px-5 shadow-md shadow-primary/20">
                  <Filter className="w-4 h-4 mr-1.5" /> Filter
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Mood Selector */}
          <motion.div
            initial="initial"
            animate="animate"
            variants={stagger}
            className="flex flex-wrap justify-center gap-3 mb-8"
          >
            {MOOD_OPTIONS.map((m, i) => (
              <motion.button
                key={m.mood}
                variants={fadeUp}
                whileHover={{ scale: 1.08, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleMoodSelect(m.mood)}
                className={`flex items-center gap-2 px-5 py-3 rounded-2xl border-2 transition-all text-sm font-medium ${
                  selectedMood === m.mood
                    ? m.color + " border-current shadow-lg scale-105"
                    : "border-border bg-card hover:border-primary/30 hover:shadow-md"
                }`}
              >
                <motion.span
                  className="text-xl"
                  animate={selectedMood === m.mood ? { rotate: [0, -10, 10, 0], scale: [1, 1.2, 1] } : {}}
                  transition={{ duration: 0.5 }}
                >
                  {m.emoji}
                </motion.span>
                {m.label}
              </motion.button>
            ))}
          </motion.div>

          {/* Cuisine Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            <Tabs value={selectedCuisine} onValueChange={setSelectedCuisine}>
              <TabsList className="bg-card/80 backdrop-blur-sm flex-wrap h-auto gap-1 p-1.5 shadow-soft">
                {CUISINE_FILTERS.map(c => (
                  <TabsTrigger key={c} value={c} className="rounded-xl text-sm data-[state=active]:shadow-md">{c}</TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </motion.div>
        </motion.div>
      </section>

      {/* Stats Banner */}
      <AnimatedSection className="max-w-6xl mx-auto px-4 mb-12">
        <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              variants={scaleUp}
              whileHover={{ y: -4, scale: 1.02 }}
              className="glass rounded-2xl p-5 text-center group cursor-default"
            >
              <stat.icon className={`w-6 h-6 mx-auto mb-2 ${stat.color} group-hover:scale-110 transition-transform`} />
              <div className="text-2xl font-bold font-display">{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </AnimatedSection>

      {/* Popular Categories */}
      <AnimatedSection className="max-w-6xl mx-auto px-4 mb-14">
        <motion.div variants={fadeUp} className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold font-display">Popular Categories</h2>
          <Button variant="ghost" size="sm" className="text-primary">
            View All <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </motion.div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {POPULAR_CATEGORIES.map((cat, i) => (
            <motion.button
              key={cat.name}
              variants={scaleUp}
              whileHover={{ y: -6, scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedCuisine(cat.name === "Coffee" || cat.name === "Salads" ? "All" : cat.name)}
              className="flex flex-col items-center gap-2.5 p-5 rounded-2xl bg-gradient-to-br border border-border/50 hover:border-primary/30 hover:shadow-lg transition-all duration-300 group"
              style={{ backgroundImage: `linear-gradient(to bottom right, var(--tw-gradient-stops))` }}
            >
              <div className={`p-3 rounded-xl bg-gradient-to-br ${cat.gradient} group-hover:shadow-glow transition-shadow duration-300`}>
                <cat.icon className="w-6 h-6 text-foreground" />
              </div>
              <span className="text-sm font-medium">{cat.name}</span>
            </motion.button>
          ))}
        </div>
      </AnimatedSection>

      {/* AI Recommendations */}
      <AnimatePresence>
        {aiRecommendations && selectedMood && (
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-6xl mx-auto px-4 mb-12"
          >
            <Card className="border-primary/20 bg-gradient-to-r from-primary/5 via-card to-secondary/5 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-40 h-40 blob blob-primary opacity-50" />
              <CardContent className="pt-6 pb-6 relative">
                <div className="flex items-center gap-2 mb-5">
                  <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }}>
                    <Sparkles className="w-5 h-5 text-primary" />
                  </motion.div>
                  <h3 className="font-bold text-lg">AI Picks for Your Mood</h3>
                  {aiLoading && <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />}
                </div>
                {aiRecommendations.recommendations?.length > 0 && (
                  <div className="grid gap-4 md:grid-cols-3">
                    {aiRecommendations.recommendations.slice(0, 3).map((rec: any, i: number) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        whileHover={{ scale: 1.02 }}
                        className="p-5 rounded-xl bg-card border border-border hover:border-primary/30 hover:shadow-md transition-all cursor-pointer"
                      >
                        <p className="font-semibold">{rec.name}</p>
                        <p className="text-sm text-muted-foreground mt-1">{rec.restaurant}</p>
                        <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2">{rec.description}</p>
                        {rec.local_tip && (
                          <p className="text-xs text-primary mt-3 italic flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> {rec.local_tip}
                          </p>
                        )}
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto px-4 pb-20 space-y-14">
        {/* Featured */}
        {featured.length > 0 && (
          <AnimatedSection>
            <motion.div variants={fadeUp} className="flex items-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-secondary/10">
                <Crown className="w-5 h-5 text-secondary" />
              </div>
              <h2 className="text-2xl font-bold font-display">Featured Restaurants</h2>
              <Badge variant="secondary" className="ml-2">Top Rated</Badge>
            </motion.div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((r, i) => <RestaurantCard key={r.id} restaurant={r} index={i} />)}
            </div>
          </AnimatedSection>
        )}

        {/* Hidden Gems */}
        {hiddenGems.length > 0 && (
          <AnimatedSection>
            <motion.div variants={fadeUp} className="flex items-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-accent/10">
                <Sparkles className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-2xl font-bold font-display">Hidden Gems</h2>
              <Badge variant="outline" className="ml-2 border-accent/30 text-accent">Local Favorites</Badge>
            </motion.div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {hiddenGems.map((r, i) => <RestaurantCard key={r.id} restaurant={r} index={i} />)}
            </div>
          </AnimatedSection>
        )}

        {/* All Restaurants */}
        <AnimatedSection>
          <motion.div variants={fadeUp} className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold font-display">
              {searchQuery || selectedCuisine !== "All" ? "Results" : "All Restaurants"}
              <span className="text-muted-foreground text-base font-normal ml-2">({filtered.length})</span>
            </h2>
          </motion.div>
          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="h-72 rounded-2xl bg-muted/50 animate-pulse"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <motion.div variants={fadeUp}>
              <Card className="p-16 text-center glass">
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <UtensilsCrossed className="w-16 h-16 mx-auto text-muted-foreground/50 mb-5" />
                </motion.div>
                <h3 className="text-xl font-bold mb-2">No restaurants found</h3>
                <p className="text-muted-foreground mb-6">Try adjusting your search or filters</p>
                <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedCuisine("All"); }}>
                  Clear Filters
                </Button>
              </Card>
            </motion.div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {regular.map((r, i) => <RestaurantCard key={r.id} restaurant={r} index={i} />)}
            </div>
          )}
        </AnimatedSection>

        {/* How It Works */}
        <AnimatedSection className="py-8">
          <motion.div variants={fadeUp} className="text-center mb-10">
            <Badge variant="outline" className="mb-4 px-4 py-1.5">
              <Zap className="w-3 h-3 mr-1" /> Simple & Delicious
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-3">How It Works</h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              From mood to meal in three simple steps. Let our AI food companion guide your taste buds.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.step}
                variants={scaleUp}
                whileHover={{ y: -8 }}
                className="relative group"
              >
                <div className={`rounded-3xl bg-gradient-to-br ${step.color} border border-border/50 p-8 h-full transition-all duration-500 group-hover:shadow-elevated group-hover:border-primary/20`}>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-4xl font-display font-bold text-primary/20">{step.step}</span>
                    <div className="p-2.5 rounded-xl bg-card shadow-sm">
                      <step.icon className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                </div>
                {i < HOW_IT_WORKS.length - 1 && (
                  <ArrowRight className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/30" />
                )}
              </motion.div>
            ))}
          </div>
        </AnimatedSection>

        {/* CTA Section */}
        <AnimatedSection>
          <motion.div
            variants={fadeUp}
            className="relative overflow-hidden rounded-3xl gradient-hero p-10 md:p-16 text-center"
          >
            <div className="absolute inset-0 dot-pattern opacity-10" />
            <motion.div
              className="absolute top-5 right-10 w-20 h-20 rounded-full bg-white/10 blur-xl"
              animate={{ y: [0, -15, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 4, repeat: Infinity }}
            />
            <div className="relative">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-3xl md:text-4xl font-bold font-display text-primary-foreground mb-4"
              >
                Ready to discover your next favorite meal?
              </motion.h2>
              <p className="text-primary-foreground/80 max-w-xl mx-auto mb-8 text-lg">
                Join thousands of food lovers who discover amazing local dishes every day with our AI companion.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button size="lg" variant="secondary" className="rounded-xl shadow-lg text-base px-8" asChild>
                  <Link to="/auth">
                    Get Started Free <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="rounded-xl bg-white/10 border-white/20 text-primary-foreground hover:bg-white/20 text-base px-8">
                  Explore Restaurants
                </Button>
              </div>
            </div>
          </motion.div>
        </AnimatedSection>
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant: r, index = 0 }: { restaurant: Restaurant; index?: number }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <Link to={`/food/restaurant/${r.id}`}>
        <Card className="overflow-hidden group cursor-pointer hover:shadow-xl transition-all duration-500 border-border/50 hover:border-primary/20">
          <div className="relative h-48 bg-gradient-to-br from-primary/10 to-secondary/10 overflow-hidden">
            {r.cover_image ? (
              <img src={r.cover_image} alt={r.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out" />
            ) : (
              <div className="flex items-center justify-center h-full">
                <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 4, repeat: Infinity }}>
                  <UtensilsCrossed className="w-14 h-14 text-primary/20" />
                </motion.div>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="absolute top-3 left-3 flex gap-2">
              {r.is_hidden_gem && (
                <Badge className="bg-accent text-accent-foreground text-xs shadow-lg backdrop-blur-sm">✨ Hidden Gem</Badge>
              )}
              {r.is_featured && (
                <Badge className="bg-secondary text-secondary-foreground text-xs shadow-lg backdrop-blur-sm">🔥 Featured</Badge>
              )}
            </div>
            <motion.button
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.9 }}
              className="absolute top-3 right-3 p-2.5 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-all shadow-sm"
              onClick={e => { e.preventDefault(); }}
            >
              <Heart className="w-4 h-4 text-muted-foreground hover:text-destructive transition-colors" />
            </motion.button>
            {/* Bottom tags on hover */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
              <div className="flex gap-1.5">
                {r.delivery_available && (
                  <Badge variant="secondary" className="text-xs bg-card/90 backdrop-blur-sm shadow-sm">
                    <Bike className="w-3 h-3 mr-1" /> Delivery
                  </Badge>
                )}
                {r.pickup_available && (
                  <Badge variant="secondary" className="text-xs bg-card/90 backdrop-blur-sm shadow-sm">
                    <ShoppingBag className="w-3 h-3 mr-1" /> Pickup
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-2.5">
              <div>
                <h3 className="font-bold text-base group-hover:text-primary transition-colors">{r.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                  <MapPin className="w-3 h-3" />
                  {r.city || r.address || "Location N/A"}
                </div>
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-primary/10 shadow-sm">
                <Star className="w-3.5 h-3.5 text-primary fill-primary" />
                <span className="text-sm font-bold text-primary">{r.average_rating?.toFixed(1) || "New"}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3.5">
              {r.cuisine_type.slice(0, 3).map((c, i) => (
                <Badge key={i} variant="outline" className="text-xs rounded-lg">{c}</Badge>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t border-border/50">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {r.avg_prep_time_minutes || 25}min</span>
                {r.delivery_available && (
                  <span className="flex items-center gap-1 text-primary font-medium">
                    <Bike className="w-3 h-3" />
                    {r.delivery_fee > 0 ? `$${r.delivery_fee}` : "Free"} delivery
                  </span>
                )}
              </div>
              <span className="flex items-center gap-1 font-medium">{r.total_orders} orders</span>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
