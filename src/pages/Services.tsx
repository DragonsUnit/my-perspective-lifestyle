import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeServices } from "@/hooks/useRealtimeServices";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { 
  Search, Star, MapPin, Clock, Users, Sparkles, Heart,
  SlidersHorizontal, X, ChevronLeft, ChevronRight, Zap,
  Hotel, Map as MapIcon, UtensilsCrossed, Car, Tent,
  Palette, ShoppingBag, Ticket, Smartphone, Leaf,
  CalendarDays
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { toast } from "@/hooks/use-toast";

interface Service {
  id: string;
  title: string;
  short_description: string | null;
  description: string | null;
  category: string;
  base_price: number;
  currency: string;
  price_per: string;
  images: unknown;
  average_rating: number | null;
  total_reviews: number;
  location: string | null;
  duration_minutes: number | null;
  max_capacity: number | null;
  business_profiles: {
    business_name: string;
    logo_url: string | null;
    verification_status?: string;
  } | null;
}

const getServiceImages = (images: unknown): string[] => {
  if (Array.isArray(images)) {
    return images.filter((img): img is string => typeof img === "string");
  }
  return [];
};

const CATEGORIES = [
  { value: "all", label: "All", icon: Sparkles },
  { value: "accommodation", label: "Stays", icon: Hotel },
  { value: "tours", label: "Tours", icon: MapIcon },
  { value: "transport", label: "Transport", icon: Car },
  { value: "dining", label: "Dining", icon: UtensilsCrossed },
  { value: "wellness", label: "Wellness", icon: Leaf },
  { value: "adventure", label: "Adventure", icon: Tent },
  { value: "cultural", label: "Culture", icon: Palette },
  { value: "shopping", label: "Shopping", icon: ShoppingBag },
  { value: "tickets", label: "Tickets", icon: Ticket },
  { value: "digital", label: "Digital", icon: Smartphone },
];

function ServiceImageCarousel({ images, title }: { images: string[]; title: string }) {
  const [current, setCurrent] = useState(0);
  const hasImages = images.length > 0;
  
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
      {hasImages ? (
        <>
          <img
            src={images[current]}
            alt={title}
            className="w-full h-full object-cover transition-opacity duration-300"
            loading="lazy"
          />
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrent((p) => (p - 1 + images.length) % images.length); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrent((p) => (p + 1) % images.length); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                {images.slice(0, 5).map((_, i) => (
                  <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${i === current ? "bg-background w-4" : "bg-background/60"}`} />
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
          <Sparkles className="w-10 h-10 text-muted-foreground/40" />
        </div>
      )}
    </div>
  );
}

export default function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const [minRating, setMinRating] = useState(0);
  const [instantBookOnly, setInstantBookOnly] = useState(false);
  const [guests, setGuests] = useState(1);
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>({});
  const [showFilters, setShowFilters] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  useEffect(() => { fetchServices(); }, []);

  const handleServiceInsert = useCallback((newService: any) => {
    if (newService.status === "active") {
      fetchServiceById(newService.id);
      toast({ title: "✨ New experience available!", description: newService.title });
    }
  }, []);

  const handleServiceUpdate = useCallback((updatedService: any) => {
    setServices((prev) => {
      if (updatedService.status === "active") {
        const exists = prev.find((s) => s.id === updatedService.id);
        if (exists) return prev.map((s) => s.id === updatedService.id ? { ...s, ...updatedService } : s);
        fetchServiceById(updatedService.id);
        return prev;
      }
      return prev.filter((s) => s.id !== updatedService.id);
    });
  }, []);

  const handleServiceDelete = useCallback((oldService: any) => {
    setServices((prev) => prev.filter((s) => s.id !== oldService.id));
  }, []);

  useRealtimeServices({ onInsert: handleServiceInsert, onUpdate: handleServiceUpdate, onDelete: handleServiceDelete });

  const fetchServiceById = async (serviceId: string) => {
    try {
      const { data, error } = await supabase
        .from("business_services")
        .select(`id, title, short_description, description, category, base_price, currency, price_per, images, average_rating, total_reviews, location, duration_minutes, max_capacity, business_profiles!inner (business_name, logo_url, verification_status)`)
        .eq("id", serviceId).eq("status", "active").single();
      if (error) throw error;
      if (data) setServices((prev) => {
        const exists = prev.find((s) => s.id === data.id);
        if (exists) return prev.map((s) => s.id === data.id ? data : s);
        return [data, ...prev];
      });
    } catch (error) { console.error("Error fetching service:", error); }
  };

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from("business_services")
        .select(`id, title, short_description, description, category, base_price, currency, price_per, images, average_rating, total_reviews, location, duration_minutes, max_capacity, business_profiles!inner (business_name, logo_url, verification_status)`)
        .eq("status", "active").order("created_at", { ascending: false });
      if (error) throw error;
      setServices(data || []);
    } catch (error) { console.error("Error fetching services:", error); }
    finally { setLoading(false); }
  };

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const filteredServices = services.filter((service) => {
    const matchesSearch = !searchQuery || 
      service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.short_description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = category === "all" || service.category === category;
    const matchesPrice = service.base_price >= priceRange[0] && service.base_price <= priceRange[1];
    const matchesRating = !minRating || (service.average_rating && service.average_rating >= minRating);
    const matchesCapacity = !service.max_capacity || service.max_capacity >= guests;
    return matchesSearch && matchesCategory && matchesPrice && matchesRating && matchesCapacity;
  });

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", AUD: "A$", JPY: "¥" };
    return symbols[currency] || currency;
  };

  const formatDuration = (minutes: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const activeFilterCount = [
    category !== "all",
    priceRange[0] > 0 || priceRange[1] < 5000,
    minRating > 0,
    instantBookOnly,
    guests > 1,
    dateRange.from,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setCategory("all");
    setPriceRange([0, 5000]);
    setMinRating(0);
    setInstantBookOnly(false);
    setGuests(1);
    setDateRange({});
    setSearchQuery("");
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />

        {/* Search Bar - Airbnb style */}
        <div className="sticky top-16 z-40 bg-background border-b border-border">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 flex items-center gap-2 bg-card border border-border rounded-full px-4 py-2.5 shadow-sm hover:shadow-md transition-shadow">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <Input
                  placeholder="Search destinations, experiences..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border-0 bg-transparent focus-visible:ring-0 h-auto p-0 text-sm"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="shrink-0">
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
              </div>

              {/* Date Picker */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="rounded-full gap-2 hidden md:flex">
                    <CalendarDays className="w-4 h-4" />
                    {dateRange.from ? format(dateRange.from, "MMM d") : "Dates"}
                    {dateRange.to && ` - ${format(dateRange.to, "MMM d")}`}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="range"
                    selected={dateRange as any}
                    onSelect={(range: any) => setDateRange(range || {})}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>

              {/* Guests */}
              <div className="hidden md:flex items-center gap-2 border border-border rounded-full px-3 py-1.5">
                <Users className="w-4 h-4 text-muted-foreground" />
                <button onClick={() => setGuests(Math.max(1, guests - 1))} className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs hover:bg-muted-foreground/20">-</button>
                <span className="text-sm font-medium w-4 text-center">{guests}</span>
                <button onClick={() => setGuests(guests + 1)} className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs hover:bg-muted-foreground/20">+</button>
              </div>

              {/* Filters Button */}
              <Button
                variant="outline"
                size="sm"
                className="rounded-full gap-2"
                onClick={() => setShowFilters(!showFilters)}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </div>
          </div>

          {/* Category Tabs - Airbnb icon style */}
          <div className="max-w-7xl mx-auto px-4 pb-3">
            <div className="flex gap-6 overflow-x-auto scrollbar-hide">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isActive = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    onClick={() => setCategory(cat.value)}
                    className={`flex flex-col items-center gap-1.5 pb-2 pt-1 px-1 border-b-2 transition-all whitespace-nowrap min-w-fit ${
                      isActive
                        ? "border-foreground text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-xs font-medium">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Expanded Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-border bg-card"
            >
              <div className="max-w-7xl mx-auto px-4 py-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {/* Price Range */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-3 block">Price Range</label>
                    <Slider
                      value={priceRange}
                      onValueChange={setPriceRange}
                      max={5000}
                      step={50}
                      className="mb-2"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>${priceRange[0]}</span>
                      <span>${priceRange[1]}+</span>
                    </div>
                  </div>

                  {/* Rating */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-3 block">Minimum Rating</label>
                    <div className="flex gap-2">
                      {[0, 3, 3.5, 4, 4.5].map((rating) => (
                        <button
                          key={rating}
                          onClick={() => setMinRating(rating)}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                            minRating === rating
                              ? "bg-foreground text-background"
                              : "bg-muted text-muted-foreground hover:bg-muted-foreground/20"
                          }`}
                        >
                          {rating === 0 ? "Any" : <><Star className="w-3 h-3 fill-current" /> {rating}+</>}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Instant Book */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-3 block">Booking Type</label>
                    <div className="flex items-center gap-3">
                      <Switch checked={instantBookOnly} onCheckedChange={setInstantBookOnly} />
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-secondary" />
                        <span className="text-sm">Instant Book</span>
                      </div>
                    </div>
                  </div>

                  {/* Clear */}
                  <div className="flex items-end">
                    <Button variant="ghost" onClick={clearFilters} className="text-sm underline">
                      Clear all filters
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        <section className="py-6 px-4">
          <div className="max-w-7xl mx-auto">
            {/* Results count */}
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm text-muted-foreground">
                {loading ? "Loading..." : `${filteredServices.length} experience${filteredServices.length !== 1 ? "s" : ""}`}
                {category !== "all" && ` in ${CATEGORIES.find(c => c.value === category)?.label}`}
              </p>
              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="text-sm text-primary font-medium hover:underline">
                  Clear filters
                </button>
              )}
            </div>

            <AnimatePresence mode="wait">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="rounded-xl overflow-hidden">
                      <div className="aspect-[4/3] bg-muted animate-shimmer rounded-xl" />
                      <div className="py-3 space-y-2">
                        <div className="h-4 bg-muted animate-shimmer rounded w-3/4" />
                        <div className="h-3 bg-muted animate-shimmer rounded w-1/2" />
                        <div className="h-4 bg-muted animate-shimmer rounded w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredServices.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-20"
                >
                  <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No experiences found</h3>
                  <p className="text-muted-foreground mb-4">Try adjusting your filters or search terms</p>
                  <Button variant="outline" onClick={clearFilters}>Clear all filters</Button>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8"
                >
                  {filteredServices.map((service, index) => {
                    const images = getServiceImages(service.images);
                    const isSuperhost = service.business_profiles?.verification_status === "verified" || service.business_profiles?.verification_status === "premium";
                    return (
                      <motion.div
                        key={service.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                      >
                        <Link to={`/services/${service.id}`} className="group block">
                          {/* Image */}
                          <div className="relative rounded-xl overflow-hidden mb-2.5">
                            <ServiceImageCarousel images={images} title={service.title} />
                            
                            {/* Heart */}
                            <button
                              onClick={(e) => toggleFavorite(e, service.id)}
                              className="absolute top-3 right-3 z-10"
                            >
                              <Heart className={`w-6 h-6 drop-shadow-md transition-colors ${
                                favorites.has(service.id)
                                  ? "fill-destructive text-destructive"
                                  : "fill-black/30 text-background hover:fill-black/50"
                              }`} />
                            </button>

                            {/* Superhost Badge */}
                            {isSuperhost && (
                              <div className="absolute top-3 left-3 bg-background/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-semibold">
                                ⭐ Superhost
                              </div>
                            )}
                          </div>

                          {/* Info */}
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between">
                              <h3 className="font-medium text-foreground text-[15px] line-clamp-1 flex-1">
                                {service.location || service.title}
                              </h3>
                              {service.average_rating && service.average_rating > 0 && (
                                <div className="flex items-center gap-1 shrink-0 ml-2">
                                  <Star className="w-3.5 h-3.5 fill-foreground text-foreground" />
                                  <span className="text-sm font-medium">{service.average_rating.toFixed(1)}</span>
                                </div>
                              )}
                            </div>

                            <p className="text-sm text-muted-foreground line-clamp-1">
                              {service.title}
                            </p>

                            <p className="text-sm text-muted-foreground">
                              {service.business_profiles?.business_name}
                              {service.duration_minutes && ` · ${formatDuration(service.duration_minutes)}`}
                            </p>

                            <p className="text-[15px] text-foreground pt-1">
                              <span className="font-semibold">
                                {getCurrencySymbol(service.currency)}{service.base_price.toLocaleString()}
                              </span>
                              <span className="font-normal text-muted-foreground"> /{service.price_per}</span>
                            </p>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
