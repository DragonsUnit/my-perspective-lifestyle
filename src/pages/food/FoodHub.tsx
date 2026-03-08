import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useInView, useScroll, useTransform } from "framer-motion";
import {
  UtensilsCrossed, Search, MapPin, Star, Clock, Flame, Heart,
  Sparkles, Filter, ChevronRight, Bike, ShoppingBag, Zap, Leaf, TrendingUp,
  Coffee, Pizza, Salad, Globe, ArrowRight, Crown, Timer, Users, Quote, Play
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";

import foodHero from "@/assets/food-hero.jpg";
import foodPasta from "@/assets/food-pasta.jpg";
import foodBowl from "@/assets/food-bowl.jpg";
import foodPizza from "@/assets/food-pizza.jpg";
import foodTacos from "@/assets/food-tacos.jpg";
import foodSushi from "@/assets/food-sushi.jpg";
import foodHealthy from "@/assets/food-healthy.jpg";
import foodCoffee from "@/assets/food-coffee.jpg";

const MOOD_OPTIONS = [
  { emoji: "😌", label: "Comfort Food", mood: "comfort", color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700", image: foodPasta },
  { emoji: "⚡", label: "Energy Boost", mood: "energizing", color: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700", image: foodBowl },
  { emoji: "🌶️", label: "Adventurous", mood: "adventurous", color: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-300 dark:border-red-700", image: foodTacos },
  { emoji: "🥗", label: "Light & Healthy", mood: "healthy", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700", image: foodHealthy },
  { emoji: "🎉", label: "Celebration", mood: "celebration", color: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-700", image: foodSushi },
  { emoji: "😴", label: "Quick & Easy", mood: "quick", color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-700", image: foodCoffee },
];

const CUISINE_FILTERS = ["All", "Local", "Asian", "Italian", "Mexican", "Indian", "Mediterranean", "Street Food"];

const STATS = [
  { icon: UtensilsCrossed, value: "500+", label: "Restaurants", color: "text-primary" },
  { icon: Users, value: "50K+", label: "Happy Foodies", color: "text-secondary" },
  { icon: Star, value: "4.8", label: "Avg Rating", color: "text-primary" },
  { icon: Timer, value: "25min", label: "Avg Delivery", color: "text-accent" },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Tell Us Your Mood", description: "Select how you're feeling — craving comfort, adventure, or something light.", icon: Sparkles, color: "from-primary/20 to-primary/5", image: foodBowl },
  { step: "02", title: "Get Personalized Picks", description: "Our AI companion curates dishes and restaurants perfectly matched to you.", icon: Zap, color: "from-secondary/20 to-secondary/5", image: foodSushi },
  { step: "03", title: "Order & Enjoy", description: "Place your order for delivery or pickup, and track it in real-time.", icon: ShoppingBag, color: "from-accent/20 to-accent/5", image: foodPasta },
];

const POPULAR_CATEGORIES = [
  { name: "Pizza", icon: Pizza, gradient: "from-red-500/20 to-orange-500/10", image: foodPizza },
  { name: "Coffee", icon: Coffee, gradient: "from-amber-600/20 to-amber-400/10", image: foodCoffee },
  { name: "Salads", icon: Salad, gradient: "from-green-500/20 to-emerald-400/10", image: foodHealthy },
  { name: "Street Food", icon: Flame, gradient: "from-orange-500/20 to-red-400/10", image: foodTacos },
  { name: "Asian", icon: Globe, gradient: "from-primary/20 to-primary/5", image: foodSushi },
  { name: "Healthy", icon: Leaf, gradient: "from-emerald-500/20 to-green-400/10", image: foodBowl },
];

const TRENDING_DISHES = [
  { name: "Truffle Mushroom Pasta", restaurant: "La Dolce Vita", price: "$18", rating: 4.9, image: foodPasta, tag: "🔥 Trending" },
  { name: "Dragon Poke Bowl", restaurant: "Ocean Fresh", price: "$16", rating: 4.8, image: foodBowl, tag: "⭐ Top Rated" },
  { name: "Wood-Fired Margherita", restaurant: "Napoli Express", price: "$14", rating: 4.7, image: foodPizza, tag: "🍕 Classic" },
  { name: "Spicy Street Tacos", restaurant: "El Fuego", price: "$12", rating: 4.8, image: foodTacos, tag: "🌶️ Spicy" },
  { name: "Premium Sushi Set", restaurant: "Sakura Garden", price: "$28", rating: 4.9, image: foodSushi, tag: "✨ Premium" },
  { name: "Açaí Power Bowl", restaurant: "Green Boost", price: "$13", rating: 4.6, image: foodHealthy, tag: "🥗 Healthy" },
];

const TESTIMONIALS = [
  { name: "Sarah M.", text: "The mood-based suggestions are incredible! Found the coziest ramen spot when I was feeling down.", avatar: "S", mood: "😌" },
  { name: "James K.", text: "Hidden gems feature helped me discover authentic street food I'd never have found otherwise.", avatar: "J", mood: "🌶️" },
  { name: "Priya R.", text: "As a health-conscious traveler, the dietary filters and energy-based picks are a game changer.", avatar: "P", mood: "🥗" },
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
    <motion.div ref={ref} initial="initial" animate={inView ? "animate" : "initial"} variants={stagger} className={className}>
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
  const [hoveredDish, setHoveredDish] = useState<number | null>(null);
  const { toast } = useToast();

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.1]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  useEffect(() => { fetchRestaurants(); }, []);

  const fetchRestaurants = async () => {
    const { data, error } = await supabase
      .from("food_restaurants").select("*").eq("status", "active")
      .order("is_featured", { ascending: false }).order("average_rating", { ascending: false });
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
    ) || r.tags?.some(t => t.toLowerCase().includes(selectedCuisine.toLowerCase()));
    return matchesSearch && matchesCuisine;
  });

  const featured = filtered.filter(r => r.is_featured);
  const hiddenGems = filtered.filter(r => r.is_hidden_gem);
  const regular = filtered.filter(r => !r.is_featured);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* ===== HERO with Full-Bleed Image ===== */}
      <section ref={heroRef} className="relative overflow-hidden h-[85vh] min-h-[600px] max-h-[900px]">
        <motion.div style={{ scale: heroScale }} className="absolute inset-0">
          <img src={foodHero} alt="Food market" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-background" />
        </motion.div>

        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative h-full flex flex-col items-center justify-center px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.5 }}>
              <Badge className="mb-6 px-5 py-2 text-sm bg-white/10 backdrop-blur-md border-white/20 text-white shadow-2xl">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 animate-bounce-subtle" /> AI-Powered Food Discovery
              </Badge>
            </motion.div>
            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-display font-bold mb-6 leading-[1.05] text-white">
              What are you{" "}
              <span className="relative inline-block">
                <span className="text-gradient-warm">craving</span>
                <motion.span
                  className="absolute -bottom-2 left-0 right-0 h-1.5 rounded-full bg-gradient-to-r from-secondary via-accent to-secondary"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.8, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  style={{ originX: 0 }}
                />
              </span>
              <br className="sm:hidden" /> today?
            </h1>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }}
              className="text-white/80 text-lg md:text-xl max-w-2xl mx-auto mb-10">
              Discover local flavors, hidden food gems, and personalized recommendations based on your mood
            </motion.p>
          </motion.div>

          {/* Search Bar */}
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }} className="w-full max-w-2xl">
            <div className="relative group">
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-primary/30 via-accent/30 to-secondary/30 opacity-60 group-focus-within:opacity-100 transition-opacity duration-500 blur-xl" />
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  placeholder="Search restaurants, cuisines, or dishes..."
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  className="pl-14 pr-28 h-16 text-lg rounded-2xl border-2 border-white/20 focus:border-primary bg-card/95 backdrop-blur-xl shadow-2xl"
                />
                <Button size="sm" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-xl h-11 px-5 shadow-lg">
                  <Filter className="w-4 h-4 mr-1.5" /> Filter
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Floating food thumbnails */}
          <div className="absolute bottom-8 left-0 right-0 hidden lg:flex justify-center gap-4">
            {[foodPasta, foodBowl, foodPizza, foodTacos, foodSushi].map((img, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 + i * 0.1, duration: 0.5 }}
                className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white/30 shadow-xl hover:scale-110 transition-transform cursor-pointer"
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ===== Mood Selector with Images ===== */}
      <section className="max-w-6xl mx-auto px-4 -mt-14 relative z-10 mb-12">
        <motion.div initial="initial" animate="animate" variants={stagger}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {MOOD_OPTIONS.map((m) => (
            <motion.button
              key={m.mood}
              variants={scaleUp}
              whileHover={{ y: -6, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleMoodSelect(m.mood)}
              className={`relative overflow-hidden rounded-2xl h-32 group transition-all duration-300 ${
                selectedMood === m.mood ? "ring-2 ring-primary ring-offset-2 ring-offset-background shadow-glow" : "shadow-elevated hover:shadow-xl"
              }`}
            >
              <img src={m.image} alt={m.label} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
              <div className="relative h-full flex flex-col items-center justify-end p-3 text-white">
                <motion.span className="text-2xl mb-1" animate={selectedMood === m.mood ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 0.4 }}>
                  {m.emoji}
                </motion.span>
                <span className="text-xs font-semibold">{m.label}</span>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </section>

      {/* Cuisine Tabs */}
      <div className="max-w-6xl mx-auto px-4 mb-10">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Tabs value={selectedCuisine} onValueChange={setSelectedCuisine}>
            <TabsList className="bg-card/80 backdrop-blur-sm flex-wrap h-auto gap-1 p-1.5 shadow-soft">
              {CUISINE_FILTERS.map(c => (
                <TabsTrigger key={c} value={c} className="rounded-xl text-sm data-[state=active]:shadow-md">{c}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </motion.div>
      </div>

      {/* Stats */}
      <AnimatedSection className="max-w-6xl mx-auto px-4 mb-14">
        <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((stat) => (
            <motion.div key={stat.label} variants={scaleUp} whileHover={{ y: -4, scale: 1.02 }}
              className="glass rounded-2xl p-5 text-center group cursor-default">
              <stat.icon className={`w-6 h-6 mx-auto mb-2 ${stat.color} group-hover:scale-110 transition-transform`} />
              <div className="text-2xl font-bold font-display">{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </AnimatedSection>

      {/* ===== Trending Dishes — Image Carousel ===== */}
      <AnimatedSection className="max-w-6xl mx-auto px-4 mb-16">
        <motion.div variants={fadeUp} className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold font-display">Trending Right Now</h2>
            <p className="text-muted-foreground text-sm mt-1">Most ordered dishes this week</p>
          </div>
          <Button variant="ghost" size="sm" className="text-primary">
            See All <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </motion.div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {TRENDING_DISHES.map((dish, i) => (
            <motion.div
              key={dish.name}
              variants={scaleUp}
              whileHover={{ y: -8 }}
              onHoverStart={() => setHoveredDish(i)}
              onHoverEnd={() => setHoveredDish(null)}
              className="relative group cursor-pointer"
            >
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-elevated group-hover:shadow-xl transition-shadow duration-500">
                <img src={dish.image} alt={dish.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <Badge className="absolute top-3 left-3 bg-black/40 backdrop-blur-md border-white/10 text-white text-[10px]">
                  {dish.tag}
                </Badge>
                <motion.div
                  className="absolute top-3 right-3"
                  animate={hoveredDish === i ? { scale: [1, 1.2, 1] } : {}}
                  transition={{ duration: 0.3 }}
                >
                  <Heart className="w-5 h-5 text-white/70 hover:text-red-400 transition-colors drop-shadow-lg" />
                </motion.div>
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <p className="font-bold text-white text-sm leading-tight">{dish.name}</p>
                  <p className="text-white/60 text-xs mt-0.5">{dish.restaurant}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-white font-bold text-sm">{dish.price}</span>
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                      <span className="text-white text-xs font-medium">{dish.rating}</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </AnimatedSection>

      {/* AI Recommendations */}
      <AnimatePresence>
        {aiRecommendations && selectedMood && (
          <motion.section initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-6xl mx-auto px-4 mb-12">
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
                      <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }} whileHover={{ scale: 1.02 }}
                        className="p-5 rounded-xl bg-card border border-border hover:border-primary/30 hover:shadow-md transition-all cursor-pointer">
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

      {/* ===== Popular Categories with Images ===== */}
      <AnimatedSection className="max-w-6xl mx-auto px-4 mb-16">
        <motion.div variants={fadeUp} className="flex items-center justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-bold font-display">Explore by Category</h2>
          <Button variant="ghost" size="sm" className="text-primary">View All <ChevronRight className="w-4 h-4 ml-1" /></Button>
        </motion.div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {POPULAR_CATEGORIES.map((cat) => (
            <motion.button
              key={cat.name}
              variants={scaleUp}
              whileHover={{ y: -6, scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedCuisine(cat.name === "Coffee" || cat.name === "Salads" ? "All" : cat.name)}
              className="relative overflow-hidden rounded-2xl aspect-square group shadow-soft hover:shadow-xl transition-all duration-500"
            >
              <img src={cat.image} alt={cat.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
              <div className="relative h-full flex flex-col items-center justify-end p-4">
                <div className="p-2.5 rounded-xl bg-white/15 backdrop-blur-sm mb-2 group-hover:bg-white/25 transition-colors">
                  <cat.icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-white font-semibold text-sm">{cat.name}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </AnimatedSection>

      {/* ===== Featured Split Promo ===== */}
      <AnimatedSection className="max-w-6xl mx-auto px-4 mb-16">
        <div className="grid md:grid-cols-2 gap-5">
          <motion.div variants={fadeUp} whileHover={{ y: -4 }}
            className="relative overflow-hidden rounded-3xl h-72 group cursor-pointer shadow-elevated">
            <img src={foodTacos} alt="Street food" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-8">
              <Badge className="w-fit mb-3 bg-secondary text-secondary-foreground">🔥 Limited Time</Badge>
              <h3 className="text-2xl font-bold text-white mb-2">Street Food Festival</h3>
              <p className="text-white/70 text-sm mb-4 max-w-xs">Discover 50+ local street food vendors with exclusive deals this weekend</p>
              <Button size="sm" variant="secondary" className="w-fit rounded-xl shadow-lg">
                Explore Now <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </motion.div>

          <motion.div variants={fadeUp} whileHover={{ y: -4 }}
            className="relative overflow-hidden rounded-3xl h-72 group cursor-pointer shadow-elevated">
            <img src={foodHealthy} alt="Healthy eating" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-8">
              <Badge className="w-fit mb-3 bg-primary text-primary-foreground">🥗 Healthy Picks</Badge>
              <h3 className="text-2xl font-bold text-white mb-2">Eat Clean, Feel Great</h3>
              <p className="text-white/70 text-sm mb-4 max-w-xs">Curated healthy meals under 500 calories from top-rated kitchens</p>
              <Button size="sm" className="w-fit rounded-xl shadow-lg">
                Browse Healthy <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </motion.div>
        </div>
      </AnimatedSection>

      <div className="max-w-6xl mx-auto px-4 pb-20 space-y-14">
        {/* Featured Restaurants */}
        {featured.length > 0 && (
          <AnimatedSection>
            <motion.div variants={fadeUp} className="flex items-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-secondary/10"><Crown className="w-5 h-5 text-secondary" /></div>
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
              <div className="p-2 rounded-xl bg-accent/10"><Sparkles className="w-5 h-5 text-accent" /></div>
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
                <div key={i} className="h-72 rounded-2xl bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <motion.div variants={fadeUp}>
              <Card className="p-16 text-center glass">
                <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                  <UtensilsCrossed className="w-16 h-16 mx-auto text-muted-foreground/50 mb-5" />
                </motion.div>
                <h3 className="text-xl font-bold mb-2">No restaurants found</h3>
                <p className="text-muted-foreground mb-6">Try adjusting your search or filters</p>
                <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedCuisine("All"); }}>Clear Filters</Button>
              </Card>
            </motion.div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {regular.map((r, i) => <RestaurantCard key={r.id} restaurant={r} index={i} />)}
            </div>
          )}
        </AnimatedSection>

        {/* How It Works with Images */}
        <AnimatedSection className="py-8">
          <motion.div variants={fadeUp} className="text-center mb-12">
            <Badge variant="outline" className="mb-4 px-4 py-1.5"><Zap className="w-3 h-3 mr-1" /> Simple & Delicious</Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-3">How It Works</h2>
            <p className="text-muted-foreground max-w-lg mx-auto">From mood to meal in three simple steps.</p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div key={step.step} variants={scaleUp} whileHover={{ y: -8 }} className="relative group">
                <div className="rounded-3xl overflow-hidden border border-border/50 h-full transition-all duration-500 group-hover:shadow-elevated group-hover:border-primary/20 bg-card">
                  <div className="relative h-44 overflow-hidden">
                    <img src={step.image} alt={step.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-card via-card/50 to-transparent" />
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span className="text-3xl font-display font-bold text-white/40">{step.step}</span>
                      <div className="p-2 rounded-xl bg-white/15 backdrop-blur-sm">
                        <step.icon className="w-4 h-4 text-white" />
                      </div>
                    </div>
                  </div>
                  <div className="p-6 -mt-6 relative">
                    <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                  </div>
                </div>
                {i < HOW_IT_WORKS.length - 1 && (
                  <ArrowRight className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/30" />
                )}
              </motion.div>
            ))}
          </div>
        </AnimatedSection>

        {/* Testimonials */}
        <AnimatedSection className="py-4">
          <motion.div variants={fadeUp} className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold font-display mb-2">What Foodies Say</h2>
            <p className="text-muted-foreground text-sm">Real stories from our community</p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t, i) => (
              <motion.div key={t.name} variants={fadeUp} whileHover={{ y: -4 }}
                className="glass rounded-2xl p-6 relative group hover:shadow-elevated transition-all duration-300">
                <Quote className="w-8 h-8 text-primary/10 absolute top-4 right-4" />
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-sm">
                    {t.avatar}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{t.name}</p>
                    <span className="text-lg">{t.mood}</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed italic">"{t.text}"</p>
              </motion.div>
            ))}
          </div>
        </AnimatedSection>

        {/* CTA Section with Image */}
        <AnimatedSection>
          <motion.div variants={fadeUp} className="relative overflow-hidden rounded-3xl h-80 md:h-72">
            <img src={foodCoffee} alt="Join us" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30" />
            <div className="absolute inset-0 dot-pattern opacity-10" />
            <motion.div
              className="absolute top-10 right-20 w-24 h-24 rounded-full bg-secondary/20 blur-2xl"
              animate={{ y: [0, -15, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 4, repeat: Infinity }}
            />
            <div className="relative h-full flex flex-col justify-center px-8 md:px-16">
              <h2 className="text-3xl md:text-4xl font-bold font-display text-white mb-3">
                Ready to discover your next<br />favorite meal?
              </h2>
              <p className="text-white/70 max-w-md mb-6">
                Join thousands of food lovers who discover amazing local dishes every day.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button size="lg" variant="secondary" className="rounded-xl shadow-lg text-base px-8 w-fit" asChild>
                  <Link to="/auth">Get Started Free <ArrowRight className="w-4 h-4 ml-2" /></Link>
                </Button>
                <Button size="lg" variant="outline" className="rounded-xl bg-white/10 border-white/20 text-white hover:bg-white/20 text-base px-8 w-fit">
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
    <motion.div variants={fadeUp} whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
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
              {r.is_hidden_gem && <Badge className="bg-accent text-accent-foreground text-xs shadow-lg backdrop-blur-sm">✨ Hidden Gem</Badge>}
              {r.is_featured && <Badge className="bg-secondary text-secondary-foreground text-xs shadow-lg backdrop-blur-sm">🔥 Featured</Badge>}
            </div>
            <motion.button whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}
              className="absolute top-3 right-3 p-2.5 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-all shadow-sm"
              onClick={e => { e.preventDefault(); }}>
              <Heart className="w-4 h-4 text-muted-foreground hover:text-destructive transition-colors" />
            </motion.button>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
              <div className="flex gap-1.5">
                {r.delivery_available && <Badge variant="secondary" className="text-xs bg-card/90 backdrop-blur-sm shadow-sm"><Bike className="w-3 h-3 mr-1" /> Delivery</Badge>}
                {r.pickup_available && <Badge variant="secondary" className="text-xs bg-card/90 backdrop-blur-sm shadow-sm"><ShoppingBag className="w-3 h-3 mr-1" /> Pickup</Badge>}
              </div>
            </div>
          </div>
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-2.5">
              <div>
                <h3 className="font-bold text-base group-hover:text-primary transition-colors">{r.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                  <MapPin className="w-3 h-3" />{r.city || r.address || "Location N/A"}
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
                    <Bike className="w-3 h-3" />{r.delivery_fee > 0 ? `$${r.delivery_fee}` : "Free"} delivery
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
