import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeServices } from "@/hooks/useRealtimeServices";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { 
  Search, 
  Star, 
  MapPin, 
  Clock, 
  Users,
  Sparkles,
  ArrowRight,
  Heart
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  } | null;
}

const getServiceImages = (images: unknown): string[] => {
  if (Array.isArray(images)) {
    return images.filter((img): img is string => typeof img === "string");
  }
  return [];
};

const CATEGORIES = [
  { value: "all", label: "All", icon: "✨" },
  { value: "accommodation", label: "Stay", icon: "🏨" },
  { value: "tours", label: "Tours", icon: "🗺️" },
  { value: "transport", label: "Transport", icon: "🚗" },
  { value: "dining", label: "Dining", icon: "🍽️" },
  { value: "wellness", label: "Wellness", icon: "🧘" },
  { value: "adventure", label: "Adventure", icon: "🏔️" },
  { value: "cultural", label: "Culture", icon: "🎭" },
  { value: "shopping", label: "Shopping", icon: "🛍️" },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 15,
    },
  },
};

const heroTextVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 80,
      damping: 20,
    },
  },
};

export default function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  useEffect(() => {
    fetchServices();
  }, []);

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
        if (exists) {
          return prev.map((s) => 
            s.id === updatedService.id ? { ...s, ...updatedService } : s
          );
        } else {
          fetchServiceById(updatedService.id);
          return prev;
        }
      } else {
        return prev.filter((s) => s.id !== updatedService.id);
      }
    });
  }, []);

  const handleServiceDelete = useCallback((oldService: any) => {
    setServices((prev) => prev.filter((s) => s.id !== oldService.id));
  }, []);

  useRealtimeServices({
    onInsert: handleServiceInsert,
    onUpdate: handleServiceUpdate,
    onDelete: handleServiceDelete,
  });

  const fetchServiceById = async (serviceId: string) => {
    try {
      const { data, error } = await supabase
        .from("business_services")
        .select(`
          id, title, short_description, description, category, base_price,
          currency, price_per, images, average_rating, total_reviews,
          location, duration_minutes, max_capacity,
          business_profiles!inner (business_name, logo_url)
        `)
        .eq("id", serviceId)
        .eq("status", "active")
        .single();

      if (error) throw error;
      if (data) {
        setServices((prev) => {
          const exists = prev.find((s) => s.id === data.id);
          if (exists) return prev.map((s) => s.id === data.id ? data : s);
          return [data, ...prev];
        });
      }
    } catch (error) {
      console.error("Error fetching service:", error);
    }
  };

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from("business_services")
        .select(`
          id, title, short_description, description, category, base_price,
          currency, price_per, images, average_rating, total_reviews,
          location, duration_minutes, max_capacity,
          business_profiles!inner (business_name, logo_url)
        `)
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredServices = services.filter((service) => {
    const matchesSearch =
      service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.short_description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = category === "all" || service.category === category;
    return matchesSearch && matchesCategory;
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

  return (
    <PageTransition>
      <div className="min-h-screen bg-background relative overflow-hidden">
        {/* Animated Background Blobs */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <motion.div
            className="blob blob-primary w-[600px] h-[600px] -top-40 -right-40"
            animate={{
              x: [0, 50, 0],
              y: [0, 30, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="blob blob-secondary w-[500px] h-[500px] top-1/2 -left-40"
            animate={{
              x: [0, -30, 0],
              y: [0, 50, 0],
              scale: [1, 1.15, 1],
            }}
            transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="blob blob-accent w-[400px] h-[400px] bottom-20 right-1/4"
            animate={{
              x: [0, 40, 0],
              y: [0, -40, 0],
            }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <Header />

        {/* Hero Section */}
        <section className="relative pt-32 pb-20 px-6">
          <div className="max-w-7xl mx-auto text-center relative z-10">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={containerVariants}
              className="space-y-6"
            >
              <motion.div variants={heroTextVariants} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-4">
                <Sparkles className="w-4 h-4 text-secondary" />
                <span className="text-sm font-medium">Discover {services.length}+ experiences</span>
              </motion.div>
              
              <motion.h1
                variants={heroTextVariants}
                className="text-5xl md:text-7xl font-display font-bold"
              >
                <span className="text-gradient">Unforgettable</span>
                <br />
                <span className="text-foreground">Experiences Await</span>
              </motion.h1>
              
              <motion.p
                variants={heroTextVariants}
                className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto"
              >
                Curated services from verified local businesses. Book your next adventure with confidence.
              </motion.p>

              {/* Search Bar */}
              <motion.div
                variants={heroTextVariants}
                className="max-w-2xl mx-auto mt-8"
              >
                <div className="relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary via-accent to-secondary rounded-2xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity duration-500" />
                  <div className="relative glass-strong rounded-2xl p-2 flex items-center gap-2">
                    <Search className="w-5 h-5 text-muted-foreground ml-4" />
                    <Input
                      placeholder="Search experiences, destinations..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 border-0 bg-transparent focus-visible:ring-0 text-lg placeholder:text-muted-foreground/60"
                    />
                    <Button className="rounded-xl px-6 gradient-primary text-primary-foreground hover:opacity-90 transition-opacity">
                      Search
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Category Pills */}
        <section className="sticky top-16 z-40 py-4 px-6">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide"
            >
              {CATEGORIES.map((cat, index) => (
                <motion.button
                  key={cat.value}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                  onClick={() => setCategory(cat.value)}
                  className={`
                    flex items-center gap-2 px-5 py-2.5 rounded-full whitespace-nowrap
                    transition-all duration-300 font-medium text-sm
                    ${category === cat.value 
                      ? "gradient-primary text-primary-foreground shadow-glow" 
                      : "glass hover:bg-primary/10 text-foreground"
                    }
                  `}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </motion.button>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Services Grid */}
        <section className="py-12 px-6 relative z-10">
          <div className="max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                >
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="glass rounded-3xl overflow-hidden">
                      <div className="aspect-[4/3] animate-shimmer" />
                      <div className="p-6 space-y-3">
                        <div className="h-6 animate-shimmer rounded-xl w-3/4" />
                        <div className="h-4 animate-shimmer rounded-xl w-1/2" />
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : filteredServices.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="text-center py-20"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="w-24 h-24 rounded-full glass flex items-center justify-center mx-auto mb-6"
                  >
                    <Search className="w-12 h-12 text-muted-foreground" />
                  </motion.div>
                  <h3 className="text-2xl font-display font-bold mb-2">No experiences found</h3>
                  <p className="text-muted-foreground">
                    Try adjusting your search or explore different categories
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="services"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <motion.p 
                    variants={cardVariants}
                    className="text-muted-foreground mb-8 flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-secondary" />
                    {filteredServices.length} experience{filteredServices.length !== 1 ? "s" : ""} waiting for you
                  </motion.p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredServices.map((service) => (
                      <motion.div
                        key={service.id}
                        variants={cardVariants}
                        layout
                        onHoverStart={() => setHoveredCard(service.id)}
                        onHoverEnd={() => setHoveredCard(null)}
                      >
                        <Link to={`/services/${service.id}`}>
                          <motion.div
                            className="group relative glass rounded-3xl overflow-hidden cursor-pointer h-full"
                            whileHover={{ y: -8 }}
                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                          >
                            {/* Glow Effect on Hover */}
                            <motion.div
                              className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-primary via-accent to-secondary opacity-0 blur-xl"
                              animate={{ opacity: hoveredCard === service.id ? 0.3 : 0 }}
                              transition={{ duration: 0.3 }}
                            />
                            
                            <div className="relative">
                              {/* Image */}
                              <div className="aspect-[4/3] relative overflow-hidden">
                                {getServiceImages(service.images)[0] ? (
                                  <motion.img
                                    src={getServiceImages(service.images)[0]}
                                    alt={service.title}
                                    className="w-full h-full object-cover"
                                    whileHover={{ scale: 1.1 }}
                                    transition={{ duration: 0.6 }}
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                                    <Sparkles className="w-12 h-12 text-muted-foreground/50" />
                                  </div>
                                )}
                                
                                {/* Overlay Gradient */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                                
                                {/* Category Badge */}
                                <motion.div
                                  initial={{ opacity: 0, x: -20 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  className="absolute top-4 left-4"
                                >
                                  <Badge className="glass-strong text-foreground border-0 px-3 py-1">
                                    {CATEGORIES.find(c => c.value === service.category)?.icon} {service.category}
                                  </Badge>
                                </motion.div>

                                {/* Heart Button */}
                                <motion.button
                                  className="absolute top-4 right-4 w-10 h-10 rounded-full glass-strong flex items-center justify-center"
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                >
                                  <Heart className="w-5 h-5 text-white" />
                                </motion.button>

                                {/* Title on Image */}
                                <div className="absolute bottom-4 left-4 right-4">
                                  <h3 className="font-display font-bold text-xl text-white line-clamp-1 mb-1">
                                    {service.title}
                                  </h3>
                                  {service.location && (
                                    <div className="flex items-center gap-1 text-white/80 text-sm">
                                      <MapPin className="w-3.5 h-3.5" />
                                      <span>{service.location}</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Content */}
                              <div className="p-5 space-y-4">
                                <p className="text-muted-foreground text-sm line-clamp-2">
                                  {service.short_description || service.description || "Discover this amazing experience"}
                                </p>
                                
                                {/* Meta Info */}
                                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                                  {service.duration_minutes && (
                                    <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-muted/50">
                                      <Clock className="w-3.5 h-3.5" />
                                      <span>{formatDuration(service.duration_minutes)}</span>
                                    </div>
                                  )}
                                  {service.max_capacity && (
                                    <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-muted/50">
                                      <Users className="w-3.5 h-3.5" />
                                      <span>Up to {service.max_capacity}</span>
                                    </div>
                                  )}
                                </div>

                                {/* Price & Rating Row */}
                                <div className="flex items-center justify-between pt-4 border-t border-border/50">
                                  <div className="flex items-center gap-1.5">
                                    <Star className="w-4 h-4 fill-secondary text-secondary" />
                                    <span className="font-semibold">
                                      {service.average_rating?.toFixed(1) || "New"}
                                    </span>
                                    {service.total_reviews > 0 && (
                                      <span className="text-muted-foreground text-sm">
                                        ({service.total_reviews})
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-right">
                                    <span className="text-2xl font-bold text-gradient">
                                      {getCurrencySymbol(service.currency)}{service.base_price}
                                    </span>
                                    <span className="text-muted-foreground text-sm">
                                      /{service.price_per}
                                    </span>
                                  </div>
                                </div>

                                {/* Business Info */}
                                {service.business_profiles && (
                                  <div className="flex items-center justify-between pt-3">
                                    <div className="flex items-center gap-2">
                                      {service.business_profiles.logo_url ? (
                                        <img
                                          src={service.business_profiles.logo_url}
                                          alt={service.business_profiles.business_name}
                                          className="w-7 h-7 rounded-full object-cover ring-2 ring-border"
                                        />
                                      ) : (
                                        <div className="w-7 h-7 rounded-full gradient-primary flex items-center justify-center">
                                          <span className="text-xs font-bold text-primary-foreground">
                                            {service.business_profiles.business_name.charAt(0)}
                                          </span>
                                        </div>
                                      )}
                                      <span className="text-sm text-muted-foreground">
                                        {service.business_profiles.business_name}
                                      </span>
                                    </div>
                                    <motion.div
                                      className="flex items-center gap-1 text-primary font-medium text-sm"
                                      animate={{ x: hoveredCard === service.id ? 5 : 0 }}
                                    >
                                      View <ArrowRight className="w-4 h-4" />
                                    </motion.div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
