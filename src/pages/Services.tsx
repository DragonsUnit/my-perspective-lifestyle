import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeServices } from "@/hooks/useRealtimeServices";
import { Card, CardContent } from "@/components/ui/card";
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
  Filter,
  ChevronDown
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  { value: "all", label: "All Categories" },
  { value: "accommodation", label: "Accommodation" },
  { value: "tours", label: "Tours & Activities" },
  { value: "transport", label: "Transportation" },
  { value: "dining", label: "Dining & Food" },
  { value: "wellness", label: "Wellness & Spa" },
  { value: "adventure", label: "Adventure Sports" },
  { value: "cultural", label: "Cultural Experiences" },
  { value: "shopping", label: "Shopping" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "price_low", label: "Price: Low to High" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
];

export default function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    fetchServices();
  }, []);

  // Real-time updates: when a new active service is added
  const handleServiceInsert = useCallback((newService: any) => {
    if (newService.status === "active") {
      // Fetch with business profile for complete data
      fetchServiceById(newService.id);
      toast({ title: "New service available!", description: newService.title });
    }
  }, []);

  // Real-time updates: when a service is updated
  const handleServiceUpdate = useCallback((updatedService: any) => {
    setServices((prev) => {
      // If service becomes active, add it (or update it)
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
        // If service is no longer active, remove it
        return prev.filter((s) => s.id !== updatedService.id);
      }
    });
  }, []);

  // Real-time updates: when a service is deleted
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
          id,
          title,
          short_description,
          description,
          category,
          base_price,
          currency,
          price_per,
          images,
          average_rating,
          total_reviews,
          location,
          duration_minutes,
          max_capacity,
          business_profiles!inner (
            business_name,
            logo_url
          )
        `)
        .eq("id", serviceId)
        .eq("status", "active")
        .single();

      if (error) throw error;
      if (data) {
        setServices((prev) => {
          const exists = prev.find((s) => s.id === data.id);
          if (exists) {
            return prev.map((s) => s.id === data.id ? data : s);
          }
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
          id,
          title,
          short_description,
          description,
          category,
          base_price,
          currency,
          price_per,
          images,
          average_rating,
          total_reviews,
          location,
          duration_minutes,
          max_capacity,
          business_profiles!inner (
            business_name,
            logo_url
          )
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

  const filteredServices = services
    .filter((service) => {
      const matchesSearch =
        service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        service.short_description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        service.location?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = category === "all" || service.category === category;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "price_low":
          return a.base_price - b.base_price;
        case "price_high":
          return b.base_price - a.base_price;
        case "rating":
          return (b.average_rating || 0) - (a.average_rating || 0);
        default:
          return 0;
      }
    });

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      USD: "$",
      EUR: "€",
      GBP: "£",
      AUD: "A$",
      JPY: "¥",
    };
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
      <div className="min-h-screen bg-background">
        <Header />

        {/* Hero Section */}
        <section className="pt-32 pb-16 px-6 bg-gradient-to-b from-primary/5 to-background">
          <div className="max-w-7xl mx-auto text-center">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-display font-bold mb-4"
            >
              Discover Amazing Experiences
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-muted-foreground text-lg max-w-2xl mx-auto"
            >
              Browse services from verified local businesses and book unforgettable experiences
            </motion.p>
          </div>
        </section>

        {/* Filters */}
        <section className="sticky top-16 z-40 bg-background/95 backdrop-blur-sm border-b">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  placeholder="Search services, locations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-3">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="w-[180px]">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      Sort
                      <ChevronDown className="w-4 h-4 ml-2" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {SORT_OPTIONS.map((option) => (
                      <DropdownMenuItem
                        key={option.value}
                        onClick={() => setSortBy(option.value)}
                      >
                        {option.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </section>

        {/* Services Grid */}
        <section className="py-12 px-6">
          <div className="max-w-7xl mx-auto">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Card key={i} className="overflow-hidden">
                    <div className="aspect-[4/3] bg-muted animate-pulse" />
                    <CardContent className="p-5 space-y-3">
                      <div className="h-6 bg-muted animate-pulse rounded" />
                      <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                      <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredServices.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                  <Search className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No services found</h3>
                <p className="text-muted-foreground">
                  Try adjusting your search or filters to find what you're looking for
                </p>
              </div>
            ) : (
              <>
                <p className="text-muted-foreground mb-6">
                  {filteredServices.length} service{filteredServices.length !== 1 ? "s" : ""} found
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredServices.map((service, index) => (
                    <motion.div
                      key={service.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Link to={`/services/${service.id}`}>
                        <Card className="overflow-hidden group hover:shadow-lg transition-all duration-300 cursor-pointer h-full">
                          <div className="aspect-[4/3] relative overflow-hidden bg-muted">
                            {getServiceImages(service.images)[0] ? (
                              <img
                                src={getServiceImages(service.images)[0]}
                                alt={service.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                No image
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                            <Badge className="absolute top-4 left-4 bg-primary/90 text-primary-foreground">
                              {service.category}
                            </Badge>
                            <div className="absolute bottom-4 left-4 right-4">
                              <h3 className="font-display font-bold text-xl text-white line-clamp-1">
                                {service.title}
                              </h3>
                            </div>
                          </div>
                          <CardContent className="p-5">
                            <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
                              {service.short_description || service.description || "No description available"}
                            </p>
                            
                            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mb-4">
                              {service.location && (
                                <div className="flex items-center gap-1">
                                  <MapPin className="w-4 h-4" />
                                  <span className="line-clamp-1">{service.location}</span>
                                </div>
                              )}
                              {service.duration_minutes && (
                                <div className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  <span>{formatDuration(service.duration_minutes)}</span>
                                </div>
                              )}
                              {service.max_capacity && (
                                <div className="flex items-center gap-1">
                                  <Users className="w-4 h-4" />
                                  <span>Up to {service.max_capacity}</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t">
                              <div className="flex items-center gap-2">
                                <Star className="w-4 h-4 fill-secondary text-secondary" />
                                <span className="font-medium">
                                  {service.average_rating?.toFixed(1) || "New"}
                                </span>
                                {service.total_reviews > 0 && (
                                  <span className="text-muted-foreground text-sm">
                                    ({service.total_reviews})
                                  </span>
                                )}
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-lg">
                                  {getCurrencySymbol(service.currency)}{service.base_price}
                                </span>
                                <span className="text-muted-foreground text-sm">
                                  /{service.price_per}
                                </span>
                              </div>
                            </div>

                            {service.business_profiles && (
                              <div className="flex items-center gap-2 mt-4 pt-3 border-t">
                                {service.business_profiles.logo_url ? (
                                  <img
                                    src={service.business_profiles.logo_url}
                                    alt={service.business_profiles.business_name}
                                    className="w-6 h-6 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                                    <span className="text-xs font-bold text-primary">
                                      {service.business_profiles.business_name.charAt(0)}
                                    </span>
                                  </div>
                                )}
                                <span className="text-sm text-muted-foreground">
                                  {service.business_profiles.business_name}
                                </span>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
