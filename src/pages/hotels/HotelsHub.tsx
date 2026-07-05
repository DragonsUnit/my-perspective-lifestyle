import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { toast } from "@/hooks/use-toast";
import {
  Search, Star, MapPin, Heart, SlidersHorizontal,
  ChevronLeft, ChevronRight, Hotel, Tent, TreePine,
  Gem, Waves, Mountain, Coffee, Sparkles, CalendarDays,
  Users, Moon, Sunset, Flower2, ArrowRight,
  Shield, Eye, Loader2
} from "lucide-react";
import { Money } from "@/components/Money";
import { LowestPriceBadge } from "@/components/LowestPriceBadge";
import { CancellationPolicy } from "@/components/CancellationPolicy";

import heroImg from "@/assets/hotel-cliffside.jpg";
import resortImg from "@/assets/hotel-resort.jpg";
import ecolodgeImg from "@/assets/hotel-ecolodge.jpg";
import boutiqueImg from "@/assets/hotel-boutique.jpg";
import treehouseImg from "@/assets/hotel-treehouse.jpg";
import glampingImg from "@/assets/hotel-glamping.jpg";

// Types
interface HotelRoom {
  id: string;
  name: string;
  room_type: string;
  base_price_per_night: number;
  max_guests: number;
  computed_price?: number;
  is_available?: boolean;
}

interface HotelResult {
  id: string;
  name: string;
  short_description: string | null;
  description: string | null;
  hotel_type: string;
  star_rating: number;
  city: string | null;
  country: string | null;
  cover_image: string | null;
  images: unknown;
  amenities: unknown;
  mood_tags: string[] | null;
  average_rating: number;
  total_reviews: number;
  min_price_per_night: number;
  currency: string;
  is_featured: boolean;
  is_hidden_gem: boolean;
  verified: boolean;
  hotel_rooms: HotelRoom[];
}

const moodFilters = [
  { id: "all", label: "All Stays", icon: Hotel },
  { id: "calm", label: "Calm Retreat", icon: Moon },
  { id: "adventure", label: "Adventure", icon: Mountain },
  { id: "romantic", label: "Romantic", icon: Heart },
  { id: "rest", label: "Rest & Recharge", icon: Coffee },
  { id: "nature", label: "Nature Escape", icon: TreePine },
  { id: "wellness", label: "Wellness", icon: Flower2 },
];

const stayTypes = [
  { id: "all", label: "All Types", icon: Hotel },
  { id: "hotel", label: "Hotels", icon: Hotel },
  { id: "eco-lodge", label: "Eco-Lodges", icon: TreePine },
  { id: "boutique", label: "Boutique", icon: Gem },
  { id: "resort", label: "Resorts", icon: Waves },
  { id: "cabin", label: "Cabins", icon: Tent },
  { id: "villa", label: "Villas", icon: Sunset },
];

// Demo showcase stays (shown when DB is empty)
const demoStays = [
  { id: "demo-1", name: "Azure Overwater Villas", city: "Maldives", country: "Maldives", cover_image: resortImg, min_price_per_night: 450, average_rating: 4.9, total_reviews: 234, hotel_type: "resort", mood_tags: ["romantic"], amenities: ["Infinity Pool", "Spa", "Private Beach", "Butler Service"], short_description: "Wake up to crystal-clear turquoise waters in your private overwater bungalow with direct ocean access.", is_featured: true, is_hidden_gem: false, verified: true },
  { id: "demo-2", name: "Pine Ridge Eco-Lodge", city: "Canadian Rockies", country: "Canada", cover_image: ecolodgeImg, min_price_per_night: 185, average_rating: 4.8, total_reviews: 156, hotel_type: "eco-lodge", mood_tags: ["nature", "calm"], amenities: ["Fireplace", "Mountain Views", "Hiking Trails", "Organic Kitchen"], short_description: "A cozy mountain retreat surrounded by ancient pine forests with panoramic views of snow-capped peaks.", is_featured: false, is_hidden_gem: true, verified: true },
  { id: "demo-3", name: "Horizon Boutique Suite", city: "Amalfi Coast", country: "Italy", cover_image: boutiqueImg, min_price_per_night: 320, average_rating: 4.7, total_reviews: 189, hotel_type: "boutique", mood_tags: ["calm", "romantic"], amenities: ["Ocean View", "Free WiFi", "Breakfast", "Concierge"], short_description: "Minimalist luxury meets Mediterranean charm with floor-to-ceiling windows framing endless ocean sunsets.", is_featured: true, is_hidden_gem: false, verified: true },
  { id: "demo-4", name: "Canopy Treehouse Villa", city: "Ubud, Bali", country: "Indonesia", cover_image: treehouseImg, min_price_per_night: 275, average_rating: 4.9, total_reviews: 312, hotel_type: "villa", mood_tags: ["adventure", "nature"], amenities: ["Private Pool", "Jungle Views", "Open-Air Dining", "Yoga Deck"], short_description: "Elevated luxury nestled in the tropical jungle canopy with a private infinity pool overlooking the valley.", is_featured: false, is_hidden_gem: true, verified: true },
  { id: "demo-5", name: "Sahara Starlight Camp", city: "Merzouga", country: "Morocco", cover_image: glampingImg, min_price_per_night: 210, average_rating: 4.8, total_reviews: 98, hotel_type: "cabin", mood_tags: ["adventure"], amenities: ["Stargazing", "Camel Rides", "Traditional Dining", "Campfire"], short_description: "Sleep under a blanket of stars in a luxury Moroccan tent with traditional décor and desert silence.", is_featured: true, is_hidden_gem: true, verified: true },
  { id: "demo-6", name: "Aegean Cliffside Retreat", city: "Santorini", country: "Greece", cover_image: heroImg, min_price_per_night: 395, average_rating: 4.9, total_reviews: 278, hotel_type: "boutique", mood_tags: ["romantic", "calm"], amenities: ["Infinity Pool", "Caldera Views", "Wine Cellar", "Sunset Terrace"], short_description: "White-washed elegance perched on volcanic cliffs with breathtaking views of the Aegean Sea.", is_featured: true, is_hidden_gem: false, verified: true },
];

const getAmenities = (amenities: unknown): string[] => {
  if (Array.isArray(amenities)) return amenities.filter((a): a is string => typeof a === "string");
  return [];
};

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.1 } } };
const cardVariants = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: "easeOut" as const } },
};

export default function HotelsHub() {
  const [hotels, setHotels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [priceRange, setPriceRange] = useState([0, 1000]);
  const [guests, setGuests] = useState(2);
  const [showFilters, setShowFilters] = useState(false);
  const [checkIn, setCheckIn] = useState<Date>();
  const [checkOut, setCheckOut] = useState<Date>();
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [useDemo, setUseDemo] = useState(false);

  const { scrollY } = useScroll();
  const heroParallax = useTransform(scrollY, [0, 600], [0, 200]);
  const heroOpacity = useTransform(scrollY, [0, 400], [1, 0]);
  const heroScale = useTransform(scrollY, [0, 600], [1, 1.15]);

  const searchHotels = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("hotel-search", {
        body: {
          action: "search",
          searchQuery,
          mood: selectedMood,
          hotelType: selectedType,
          guests,
          minPrice: priceRange[0],
          maxPrice: priceRange[1],
          checkIn: checkIn ? format(checkIn, "yyyy-MM-dd") : undefined,
          checkOut: checkOut ? format(checkOut, "yyyy-MM-dd") : undefined,
        },
      });

      if (error) throw error;
      if (data?.hotels && data.hotels.length > 0) {
        setHotels(data.hotels);
        setUseDemo(false);
      } else {
        setUseDemo(true);
      }
    } catch {
      setUseDemo(true);
    }
    setLoading(false);
  }, [searchQuery, selectedMood, selectedType, guests, priceRange, checkIn, checkOut]);

  useEffect(() => { searchHotels(); }, [searchHotels]);

  // Filter demo stays client-side
  const displayStays = useDemo
    ? demoStays.filter((s) => {
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          if (!s.name.toLowerCase().includes(q) && !s.city.toLowerCase().includes(q)) return false;
        }
        if (selectedMood !== "all" && !(s.mood_tags || []).includes(selectedMood)) return false;
        if (selectedType !== "all" && !s.hotel_type.includes(selectedType)) return false;
        if (s.min_price_per_night < priceRange[0] || s.min_price_per_night > priceRange[1]) return false;
        return true;
      })
    : hotels;

  const toggleFavorite = (id: string) => {
    setFavorites(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const getLowestPrice = (hotel: any) => {
    if (hotel.hotel_rooms?.length > 0) {
      const prices = hotel.hotel_rooms.map((r: any) => r.computed_price || r.base_price_per_night);
      return Math.min(...prices);
    }
    return hotel.min_price_per_night || 0;
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background overflow-x-hidden">
        <Header />

        {/* HERO WITH PARALLAX */}
        <section className="relative h-[85vh] min-h-[600px] overflow-hidden">
          <motion.div style={{ y: heroParallax, scale: heroScale }} className="absolute inset-0">
            <img src={heroImg} alt="Stunning cliffside hotel" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/10 to-background" />
            <div className="absolute inset-0 bg-gradient-to-r from-background/60 via-transparent to-transparent" />
          </motion.div>

          <motion.div style={{ opacity: heroOpacity }} className="relative z-10 h-full flex flex-col justify-center max-w-7xl mx-auto px-4 sm:px-6">
            <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
              <Badge className="mb-5 bg-primary/20 text-primary-foreground border-primary/30 backdrop-blur-md px-4 py-2 text-sm font-medium">
                <Sparkles className="w-4 h-4 mr-2" /> AI-Powered Travel Companion
              </Badge>
              <h1 className="font-display text-5xl md:text-7xl font-bold text-primary-foreground mb-5 tracking-tight leading-[1.1]">
                Find Your<br />
                <span className="bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent">Perfect Stay</span>
              </h1>
              <p className="text-primary-foreground/80 text-lg md:text-xl max-w-xl mb-8 leading-relaxed">
                Discover mood-matched accommodations — from serene eco-lodges to vibrant boutique hotels and hidden gems worldwide.
              </p>
            </motion.div>

            {/* Search Bar */}
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }}
              className="max-w-4xl bg-card/90 backdrop-blur-2xl border border-border/50 rounded-2xl p-4 shadow-2xl shadow-primary/10"
            >
              <div className="flex flex-col md:flex-row gap-3 items-center">
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input placeholder="Search by destination, hotel name, or vibe..." value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)} className="pl-11 h-12 bg-background/50 border-border/50 text-base" />
                </div>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-12 gap-2 min-w-[130px]">
                      <CalendarDays className="w-4 h-4" />{checkIn ? format(checkIn, "MMM d") : "Check-in"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={checkIn} onSelect={setCheckIn} /></PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-12 gap-2 min-w-[130px]">
                      <CalendarDays className="w-4 h-4" />{checkOut ? format(checkOut, "MMM d") : "Check-out"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={checkOut} onSelect={setCheckOut} disabled={d => checkIn ? d < checkIn : false} /></PopoverContent>
                </Popover>
                <div className="flex items-center gap-2 h-12 px-4 border border-border rounded-lg bg-background/50">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <button onClick={() => setGuests(Math.max(1, guests - 1))} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-foreground font-bold hover:bg-primary/10 transition-colors">−</button>
                  <span className="text-sm font-medium w-4 text-center">{guests}</span>
                  <button onClick={() => setGuests(Math.min(10, guests + 1))} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-foreground font-bold hover:bg-primary/10 transition-colors">+</button>
                </div>
                <Button className="h-12 px-6 bg-primary hover:bg-primary/90 gap-2" onClick={searchHotels} disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Search
                </Button>
              </div>

              <AnimatePresence>
                {showFilters && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="pt-4 mt-4 border-t border-border">
                      <p className="text-sm font-medium text-foreground mb-2">Price per night: ${priceRange[0]} – ${priceRange[1]}</p>
                      <Slider value={priceRange} onValueChange={setPriceRange} min={0} max={2000} step={25} className="w-full" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }} className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
            <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="w-8 h-12 rounded-full border-2 border-primary-foreground/30 flex items-start justify-center p-2">
              <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity }} className="w-1.5 h-3 bg-primary-foreground/60 rounded-full" />
            </motion.div>
          </motion.div>
        </section>

        {/* MOOD FILTERS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-20 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-2xl p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-secondary" /> How are you feeling today?
              </p>
              <Button variant="ghost" size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-1.5 text-muted-foreground">
                <SlidersHorizontal className="w-4 h-4" /> Filters
              </Button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {moodFilters.map((mood, i) => {
                const Icon = mood.icon;
                const active = selectedMood === mood.id;
                return (
                  <motion.button key={mood.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                    onClick={() => setSelectedMood(mood.id)}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-full whitespace-nowrap text-sm font-medium transition-all duration-300 border ${
                      active ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20 scale-105" : "bg-background text-foreground border-border hover:border-primary/40 hover:bg-primary/5 hover:shadow-md"
                    }`}>
                    <Icon className="w-4 h-4" />{mood.label}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </section>

        {/* STAY TYPE TABS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-10">
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {stayTypes.map((type, i) => {
              const Icon = type.icon;
              const active = selectedType === type.id;
              return (
                <motion.button key={type.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }} whileHover={{ y: -2 }} onClick={() => setSelectedType(type.id)}
                  className={`flex flex-col items-center gap-2 px-6 py-4 rounded-2xl text-xs font-medium transition-all duration-300 border min-w-[90px] ${
                    active ? "bg-secondary/10 text-secondary border-secondary/30 shadow-md shadow-secondary/10" : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-secondary/20 hover:shadow-sm"
                  }`}>
                  <Icon className={`w-6 h-6 transition-transform duration-300 ${active ? "scale-110" : ""}`} />{type.label}
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* RESULTS GRID */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">
                {selectedMood !== "all" ? `${moodFilters.find(m => m.id === selectedMood)?.label} Stays` : "Curated Stays"}
              </h2>
              <p className="text-muted-foreground mt-1">
                {loading ? "Searching..." : `${displayStays.length} accommodations found`}
                {useDemo && !loading && <span className="text-xs ml-2 text-secondary">(Showcase)</span>}
              </p>
            </div>
          </motion.div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-3xl overflow-hidden border border-border animate-pulse">
                  <div className="aspect-[4/3] bg-muted" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="flex gap-2"><div className="h-6 bg-muted rounded-full w-20" /><div className="h-6 bg-muted rounded-full w-16" /></div>
                    <div className="h-8 bg-muted rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayStays.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
              <Hotel className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-xl font-display font-semibold text-foreground mb-2">No stays match your mood</h3>
              <p className="text-muted-foreground mb-6">Try adjusting your filters</p>
              <Button onClick={() => { setSearchQuery(""); setSelectedType("all"); setSelectedMood("all"); setPriceRange([0, 1000]); }}>Clear Filters</Button>
            </motion.div>
          ) : (
            <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              <AnimatePresence mode="popLayout">
                {displayStays.map((stay: any) => {
                  const amenities = getAmenities(stay.amenities);
                  const price = useDemo ? stay.min_price_per_night : getLowestPrice(stay);
                  const img = stay.cover_image || resortImg;
                  const location = [stay.city, stay.country].filter(Boolean).join(", ");
                  const isDemo = stay.id.startsWith("demo-");

                  return (
                    <motion.div key={stay.id} variants={cardVariants} layout exit={{ opacity: 0, scale: 0.9 }}
                      onHoverStart={() => setHoveredCard(stay.id)} onHoverEnd={() => setHoveredCard(null)}
                      className="group relative bg-card rounded-3xl overflow-hidden border border-border hover:border-primary/30 transition-all duration-500"
                      style={{ boxShadow: hoveredCard === stay.id ? "0 20px 60px -15px hsl(var(--primary) / 0.15)" : "none" }}>
                      
                      <Link to={isDemo ? "#" : `/hotels/${stay.id}`}>
                        <div className="relative aspect-[4/3] overflow-hidden">
                          <motion.img src={img} alt={stay.name} className="w-full h-full object-cover"
                            animate={{ scale: hoveredCard === stay.id ? 1.08 : 1 }} transition={{ duration: 0.7, ease: "easeOut" }} />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: hoveredCard === stay.id ? 1 : 0 }}
                            className="absolute inset-0 bg-black/20 flex items-center justify-center">
                            <motion.div initial={{ scale: 0.8 }} animate={{ scale: hoveredCard === stay.id ? 1 : 0.8 }}
                              className="bg-primary-foreground/90 backdrop-blur-sm rounded-full px-6 py-3 flex items-center gap-2 text-sm font-semibold text-foreground shadow-xl">
                              <Eye className="w-4 h-4" /> View Details
                            </motion.div>
                          </motion.div>

                          <button onClick={(e) => { e.preventDefault(); toggleFavorite(stay.id); }}
                            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-background/60 backdrop-blur-md flex items-center justify-center hover:bg-background/90 transition-all z-10 hover:scale-110">
                            <Heart className={`w-5 h-5 transition-all ${favorites.has(stay.id) ? "fill-accent text-accent scale-110" : "text-primary-foreground"}`} />
                          </button>

                          <div className="absolute top-4 left-4 flex gap-2">
                            <Badge className="bg-primary/80 text-primary-foreground backdrop-blur-md border-0 text-xs px-3 py-1 capitalize">{stay.hotel_type}</Badge>
                            {stay.is_hidden_gem && <Badge className="bg-secondary/80 text-secondary-foreground backdrop-blur-md border-0 text-xs px-3 py-1"><Gem className="w-3 h-3 mr-1" />Hidden Gem</Badge>}
                          </div>

                          {stay.verified && (
                            <div className="absolute top-4 left-4 mt-8"><Badge className="bg-background/60 backdrop-blur-md border-0 text-xs text-foreground"><Shield className="w-3 h-3 mr-1" />Verified</Badge></div>
                          )}

                          <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2">
                            <div className="flex items-center gap-1 bg-background/70 backdrop-blur-md rounded-full px-3 py-1">
                              <Star className="w-3.5 h-3.5 text-secondary fill-secondary" />
                              <span className="text-xs font-bold text-foreground">{stay.average_rating?.toFixed(1)}</span>
                            </div>
                            <span className="text-xs text-primary-foreground/80">({stay.total_reviews} reviews)</span>
                            {stay.star_rating > 0 && (
                              <div className="flex gap-0.5 ml-auto">
                                {[...Array(stay.star_rating)].map((_, i) => <Star key={i} className="w-3 h-3 text-secondary fill-secondary" />)}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="p-5">
                          <h3 className="font-display font-bold text-foreground text-lg leading-tight">{stay.name}</h3>
                          {location && <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1"><MapPin className="w-3.5 h-3.5 flex-shrink-0 text-secondary" /> {location}</p>}
                          {stay.short_description && <p className="text-sm text-muted-foreground line-clamp-2 mt-2 leading-relaxed">{stay.short_description}</p>}

                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {amenities.slice(0, 3).map((a, i) => (
                              <span key={i} className="text-xs px-3 py-1.5 bg-muted/80 rounded-full text-muted-foreground font-medium">{a}</span>
                            ))}
                            {amenities.length > 3 && <span className="text-xs px-3 py-1.5 bg-primary/10 rounded-full text-primary font-medium">+{amenities.length - 3}</span>}
                          </div>

                          <div className="flex items-center gap-2 mt-3">
                            <CancellationPolicy compact policy={{ free_until_hours: 48, partial_refund_percent: 50, partial_refund_until_hours: 24 }} />
                            {!isDemo && <LowestPriceBadge hotelId={stay.id} currentPrice={price} />}
                          </div>

                          <div className="flex items-end justify-between pt-3 mt-3 border-t border-border">
                            <div>
                              <span className="text-xs text-muted-foreground">from</span>
                              <div className="flex items-baseline gap-1">
                                <Money amount={price} className="text-2xl font-bold text-foreground" />
                                <span className="text-sm text-muted-foreground">/ night</span>
                              </div>
                            </div>
                            <motion.div whileHover={{ x: 4 }} className="flex items-center gap-1 text-primary text-sm font-semibold">
                              Book Now <ArrowRight className="w-4 h-4" />
                            </motion.div>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </section>

        {/* WHY AERO */}
        <section className="relative py-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background" />
          <div className="absolute top-10 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[100px]" />
          <div className="absolute bottom-10 right-1/4 w-72 h-72 bg-secondary/5 rounded-full blur-[80px]" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
              <Badge className="mb-4 bg-secondary/10 text-secondary border-secondary/20 px-4 py-1.5">Why Travelers Love Aero</Badge>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">More Than a Booking Platform</h2>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { icon: Sparkles, title: "Mood-Matched Stays", desc: "Our AI understands your energy and recommends places that match how you feel right now.", gradient: "from-primary/10 to-primary/5" },
                { icon: Gem, title: "Hidden Gems", desc: "Discover authentic local stays, eco-lodges, and boutique hotels that big platforms miss.", gradient: "from-secondary/10 to-secondary/5" },
                { icon: Shield, title: "Verified & Trusted", desc: "Every property is verified for quality, safety, and authenticity by our local team.", gradient: "from-accent/10 to-accent/5" },
              ].map((f, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                  transition={{ delay: i * 0.15, duration: 0.6 }} whileHover={{ y: -6 }}
                  className={`p-8 rounded-3xl bg-gradient-to-br ${f.gradient} border border-border/50 backdrop-blur-sm transition-shadow duration-300 hover:shadow-xl`}>
                  <div className="w-14 h-14 rounded-2xl bg-background/80 border border-border flex items-center justify-center mb-5">
                    <f.icon className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground mb-2">{f.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="relative rounded-3xl overflow-hidden">
            <img src={treehouseImg} alt="" className="w-full h-72 md:h-80 object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/70 to-transparent" />
            <div className="absolute inset-0 flex items-center px-8 md:px-14">
              <div className="max-w-lg">
                <h3 className="font-display text-2xl md:text-3xl font-bold text-primary-foreground mb-3">List Your Property on Aero</h3>
                <p className="text-primary-foreground/80 mb-6 leading-relaxed">Join our curated network and reach mood-conscious travelers from around the world.</p>
                <Link to="/business/auth">
                  <Button className="bg-secondary hover:bg-secondary/90 text-secondary-foreground px-8 h-12 text-base font-semibold gap-2">
                    Become a Partner <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </PageTransition>
  );
}
