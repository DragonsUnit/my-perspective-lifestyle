import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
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
  Search, Star, MapPin, Heart, SlidersHorizontal, X,
  ChevronLeft, ChevronRight, Hotel, Tent, TreePine,
  Gem, Waves, Mountain, Coffee, Sparkles, CalendarDays,
  Users, Moon, Sun, Zap, Sunset, Wind, Flower2
} from "lucide-react";

interface HotelListing {
  id: string;
  title: string;
  short_description: string | null;
  description: string | null;
  category: string;
  subcategory: string | null;
  base_price: number;
  currency: string;
  price_per: string;
  images: unknown;
  average_rating: number | null;
  total_reviews: number;
  location: string | null;
  max_capacity: number | null;
  amenities: unknown;
  business_profiles: {
    business_name: string;
    logo_url: string | null;
    verification_status?: string;
  } | null;
}

const moodFilters = [
  { id: "all", label: "All Stays", icon: Hotel, color: "primary" },
  { id: "calm", label: "Calm Retreat", icon: Moon, color: "primary" },
  { id: "adventure", label: "Adventure", icon: Mountain, color: "secondary" },
  { id: "romantic", label: "Romantic", icon: Heart, color: "accent" },
  { id: "rest", label: "Rest & Recharge", icon: Coffee, color: "primary" },
  { id: "nature", label: "Nature Escape", icon: TreePine, color: "primary" },
  { id: "wellness", label: "Wellness", icon: Flower2, color: "accent" },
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

const getImages = (images: unknown): string[] => {
  if (Array.isArray(images)) return images.filter((img): img is string => typeof img === "string");
  return [];
};

const getAmenities = (amenities: unknown): string[] => {
  if (Array.isArray(amenities)) return amenities.filter((a): a is string => typeof a === "string");
  return [];
};

export default function HotelsHub() {
  const [listings, setListings] = useState<HotelListing[]>([]);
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
  const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({});

  const fetchListings = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("business_services")
      .select("*, business_profiles(business_name, logo_url, verification_status)")
      .eq("status", "active")
      .in("category", ["Hotels", "Accommodation", "Resort", "Villa", "Lodge", "Eco-Lodge", "Boutique Hotel", "Cabin"])
      .order("average_rating", { ascending: false });

    if (error) {
      toast({ title: "Error loading stays", description: error.message, variant: "destructive" });
    } else {
      setListings(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchListings(); }, [fetchListings]);

  const filteredListings = listings.filter((l) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!l.title.toLowerCase().includes(q) && !l.location?.toLowerCase().includes(q) && !l.short_description?.toLowerCase().includes(q)) return false;
    }
    if (l.base_price < priceRange[0] || l.base_price > priceRange[1]) return false;
    if (selectedType !== "all" && !l.category.toLowerCase().includes(selectedType) && !l.subcategory?.toLowerCase().includes(selectedType)) return false;
    return true;
  });

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const cycleImage = (id: string, dir: 1 | -1, maxLen: number) => {
    setImageIndexes(prev => {
      const curr = prev[id] || 0;
      return { ...prev, [id]: (curr + dir + maxLen) % maxLen };
    });
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />

        {/* Hero */}
        <section className="relative overflow-hidden pt-24 pb-16">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-background to-secondary/5" />
          <div className="absolute top-20 right-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-10 left-10 w-56 h-56 bg-secondary/10 rounded-full blur-3xl" />
          
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
              <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 px-4 py-1.5 text-sm font-medium">
                <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Mood-Matched Stays
              </Badge>
              <h1 className="font-display text-4xl md:text-6xl font-bold text-foreground mb-4 tracking-tight">
                Find Your <span className="text-primary">Perfect Stay</span>
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Discover accommodations that match your mood, energy, and travel style — from serene eco-lodges to vibrant boutique hotels.
              </p>
            </motion.div>

            {/* Search Bar */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="max-w-4xl mx-auto bg-card/80 backdrop-blur-xl border border-border rounded-2xl p-4 shadow-lg"
            >
              <div className="flex flex-col md:flex-row gap-3 items-center">
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="Search by destination, hotel name, or vibe..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-11 h-12 bg-background/50 border-border/50 text-base"
                  />
                </div>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-12 gap-2 min-w-[140px]">
                      <CalendarDays className="w-4 h-4" />
                      {checkIn ? format(checkIn, "MMM d") : "Check-in"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={checkIn} onSelect={setCheckIn} />
                  </PopoverContent>
                </Popover>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-12 gap-2 min-w-[140px]">
                      <CalendarDays className="w-4 h-4" />
                      {checkOut ? format(checkOut, "MMM d") : "Check-out"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={checkOut} onSelect={setCheckOut} disabled={(d) => checkIn ? d < checkIn : false} />
                  </PopoverContent>
                </Popover>

                <div className="flex items-center gap-2 h-12 px-4 border border-border rounded-lg bg-background/50">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <button onClick={() => setGuests(Math.max(1, guests - 1))} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-foreground font-bold hover:bg-primary/10">−</button>
                  <span className="text-sm font-medium w-4 text-center">{guests}</span>
                  <button onClick={() => setGuests(Math.min(10, guests + 1))} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-foreground font-bold hover:bg-primary/10">+</button>
                </div>

                <Button onClick={() => setShowFilters(!showFilters)} variant="outline" className="h-12">
                  <SlidersHorizontal className="w-4 h-4" />
                </Button>
              </div>

              <AnimatePresence>
                {showFilters && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="pt-4 mt-4 border-t border-border">
                      <div className="flex flex-col gap-4">
                        <div>
                          <p className="text-sm font-medium text-foreground mb-2">Price per night: ${priceRange[0]} – ${priceRange[1]}</p>
                          <Slider value={priceRange} onValueChange={setPriceRange} min={0} max={2000} step={25} className="w-full" />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* Mood Chips */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-6">
          <p className="text-sm font-medium text-muted-foreground mb-3">How are you feeling today?</p>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {moodFilters.map((mood) => {
              const Icon = mood.icon;
              const active = selectedMood === mood.id;
              return (
                <button key={mood.id} onClick={() => setSelectedMood(mood.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full whitespace-nowrap text-sm font-medium transition-all border ${
                    active ? "bg-primary text-primary-foreground border-primary shadow-lg" : "bg-card text-foreground border-border hover:border-primary/40 hover:bg-primary/5"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {mood.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Stay Type Tabs */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mb-8">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {stayTypes.map((type) => {
              const Icon = type.icon;
              const active = selectedType === type.id;
              return (
                <button key={type.id} onClick={() => setSelectedType(type.id)}
                  className={`flex flex-col items-center gap-1.5 px-5 py-3 rounded-xl text-xs font-medium transition-all border min-w-[80px] ${
                    active ? "bg-secondary/10 text-secondary border-secondary/30" : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-border"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {type.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Results */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
          <div className="flex items-center justify-between mb-6">
            <p className="text-muted-foreground text-sm">
              {loading ? "Searching..." : `${filteredListings.length} stays found`}
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl overflow-hidden border border-border animate-pulse">
                  <div className="aspect-[4/3] bg-muted" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="h-4 bg-muted rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredListings.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
              <Hotel className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-xl font-display font-semibold text-foreground mb-2">No stays found</h3>
              <p className="text-muted-foreground mb-6">Try adjusting your filters or search query</p>
              <Button onClick={() => { setSearchQuery(""); setSelectedType("all"); setSelectedMood("all"); setPriceRange([0, 1000]); }}>
                Clear Filters
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredListings.map((listing, idx) => {
                  const images = getImages(listing.images);
                  const imgIdx = imageIndexes[listing.id] || 0;
                  const amenities = getAmenities(listing.amenities).slice(0, 4);
                  const placeholder = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&h=400&fit=crop";

                  return (
                    <motion.div
                      key={listing.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: idx * 0.05 }}
                      className="group bg-card rounded-2xl overflow-hidden border border-border hover:shadow-xl hover:shadow-primary/5 transition-all duration-300"
                    >
                      {/* Image Carousel */}
                      <div className="relative aspect-[4/3] overflow-hidden">
                        <Link to={`/hotels/${listing.id}`}>
                          <img
                            src={images[imgIdx] || placeholder}
                            alt={listing.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </Link>

                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                        {/* Favorite */}
                        <button onClick={() => toggleFavorite(listing.id)}
                          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-background/70 backdrop-blur-sm flex items-center justify-center hover:bg-background/90 transition-colors z-10"
                        >
                          <Heart className={`w-4.5 h-4.5 transition-colors ${favorites.has(listing.id) ? "fill-accent text-accent" : "text-foreground/70"}`} />
                        </button>

                        {/* Image Nav */}
                        {images.length > 1 && (
                          <>
                            <button onClick={() => cycleImage(listing.id, -1, images.length)}
                              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/70 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button onClick={() => cycleImage(listing.id, 1, images.length)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/70 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                              {images.map((_, i) => (
                                <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === imgIdx ? "bg-white" : "bg-white/40"}`} />
                              ))}
                            </div>
                          </>
                        )}

                        {/* Category Badge */}
                        <Badge className="absolute top-3 left-3 bg-primary/80 text-primary-foreground backdrop-blur-sm border-0 text-xs">
                          {listing.subcategory || listing.category}
                        </Badge>
                      </div>

                      {/* Content */}
                      <Link to={`/hotels/${listing.id}`} className="block p-5">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-display font-semibold text-foreground text-lg truncate">{listing.title}</h3>
                            {listing.location && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3.5 h-3.5 flex-shrink-0" /> {listing.location}
                              </p>
                            )}
                          </div>
                          {listing.average_rating && listing.average_rating > 0 && (
                            <div className="flex items-center gap-1 ml-3 bg-primary/10 px-2.5 py-1 rounded-lg">
                              <Star className="w-3.5 h-3.5 text-secondary fill-secondary" />
                              <span className="text-sm font-semibold text-foreground">{listing.average_rating.toFixed(1)}</span>
                            </div>
                          )}
                        </div>

                        {listing.short_description && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{listing.short_description}</p>
                        )}

                        {amenities.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {amenities.map((a, i) => (
                              <span key={i} className="text-xs px-2.5 py-1 bg-muted rounded-full text-muted-foreground">{a}</span>
                            ))}
                          </div>
                        )}

                        <div className="flex items-end justify-between pt-2 border-t border-border">
                          <div>
                            <span className="text-2xl font-bold text-foreground">${listing.base_price}</span>
                            <span className="text-sm text-muted-foreground ml-1">/ {listing.price_per}</span>
                          </div>
                          {listing.business_profiles && (
                            <span className="text-xs text-muted-foreground">by {listing.business_profiles.business_name}</span>
                          )}
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>
    </PageTransition>
  );
}
