import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import BookingForm from "@/components/booking/BookingForm";
import PropertyQA from "@/components/service/PropertyQA";
import ReviewSummaryCard from "@/components/service/ReviewSummaryCard";
import { 
  Star, 
  MapPin, 
  Clock, 
  Users,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Shield,
  MessageCircle,
  Share2,
  Heart
} from "lucide-react";
import { toast } from "sonner";

interface Service {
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
  total_bookings: number;
  location: string | null;
  duration_minutes: number | null;
  max_capacity: number | null;
  base_occupancy: number | null;
  extra_person_charge: number | null;
  amenities: unknown;
  inclusions: unknown;
  exclusions: unknown;
  cancellation_policy: string | null;
  business_id: string;
  business_profiles: {
    id: string;
    business_name: string;
    logo_url: string | null;
    description: string | null;
    average_rating: number | null;
    total_reviews: number;
    verification_status: string;
  } | null;
}

interface Review {
  id: string;
  customer_name: string;
  rating: number;
  title: string | null;
  content: string | null;
  created_at: string;
  is_verified: boolean;
  business_response: string | null;
}

const getServiceImages = (images: unknown): string[] => {
  if (Array.isArray(images)) {
    return images.filter((img): img is string => typeof img === "string");
  }
  return [];
};

const getArrayItems = (items: unknown): string[] => {
  if (Array.isArray(items)) {
    return items.filter((item): item is string => typeof item === "string");
  }
  return [];
};

export default function ServiceDetail() {
  const { id } = useParams<{ id: string }>();
  const [service, setService] = useState<Service | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showBookingForm, setShowBookingForm] = useState(false);

  useEffect(() => {
    if (id) {
      fetchService();
      fetchReviews();
    }
  }, [id]);

  const fetchService = async () => {
    try {
      const { data, error } = await supabase
        .from("business_services")
        .select(`
          *,
          business_profiles!inner (
            id,
            business_name,
            logo_url,
            description,
            average_rating,
            total_reviews,
            verification_status
          )
        `)
        .eq("id", id)
        .eq("status", "active")
        .single();

      if (error) throw error;
      setService(data);
    } catch (error) {
      console.error("Error fetching service:", error);
      toast.error("Service not found");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const { data, error } = await supabase
        .from("business_reviews")
        .select("*")
        .eq("service_id", id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error("Error fetching reviews:", error);
    }
  };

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
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hour${hours > 1 ? "s" : ""}`;
  };

  const images = service ? getServiceImages(service.images) : [];
  const amenities = service ? getArrayItems(service.amenities) : [];
  const inclusions = service ? getArrayItems(service.inclusions) : [];
  const exclusions = service ? getArrayItems(service.exclusions) : [];

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background">
          <Header />
          <div className="pt-24 px-6">
            <div className="max-w-7xl mx-auto">
              <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <div className="aspect-[16/9] bg-muted animate-pulse rounded-xl" />
                  <div className="h-8 bg-muted animate-pulse rounded w-3/4" />
                  <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
                </div>
                <div className="h-96 bg-muted animate-pulse rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  if (!service) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background">
          <Header />
          <div className="pt-32 text-center">
            <h1 className="text-2xl font-bold mb-4">Service Not Found</h1>
            <p className="text-muted-foreground mb-6">The service you're looking for doesn't exist or is no longer available.</p>
            <Button asChild>
              <Link to="/services">Browse Services</Link>
            </Button>
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />

        <div className="pt-24 pb-16 px-6">
          <div className="max-w-7xl mx-auto">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
              <Link to="/services" className="hover:text-foreground transition-colors">
                Services
              </Link>
              <span>/</span>
              <span className="text-foreground">{service.title}</span>
            </nav>

            <div className="grid lg:grid-cols-3 gap-8">
              {/* Left Column - Details */}
              <div className="lg:col-span-2 space-y-8">
                {/* Image Gallery */}
                <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-muted">
                  {images.length > 0 ? (
                    <>
                      <motion.img
                        key={currentImageIndex}
                        src={images[currentImageIndex]}
                        alt={service.title}
                        className="w-full h-full object-cover"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                      />
                      {images.length > 1 && (
                        <>
                          <Button
                            variant="secondary"
                            size="icon"
                            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full"
                            onClick={prevImage}
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="icon"
                            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full"
                            onClick={nextImage}
                          >
                            <ChevronRight className="w-5 h-5" />
                          </Button>
                          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                            {images.map((_, index) => (
                              <button
                                key={index}
                                className={`w-2 h-2 rounded-full transition-all ${
                                  index === currentImageIndex
                                    ? "bg-white w-6"
                                    : "bg-white/50"
                                }`}
                                onClick={() => setCurrentImageIndex(index)}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      No images available
                    </div>
                  )}
                  
                  {/* Action buttons */}
                  <div className="absolute top-4 right-4 flex gap-2">
                    <Button variant="secondary" size="icon" className="rounded-full">
                      <Heart className="w-5 h-5" />
                    </Button>
                    <Button variant="secondary" size="icon" className="rounded-full">
                      <Share2 className="w-5 h-5" />
                    </Button>
                  </div>
                </div>

                {/* Thumbnails */}
                {images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {images.map((img, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                          index === currentImageIndex
                            ? "border-primary"
                            : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Title & Meta */}
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <Badge>{service.category}</Badge>
                    {service.subcategory && (
                      <Badge variant="outline">{service.subcategory}</Badge>
                    )}
                  </div>
                  <h1 className="text-3xl md:text-4xl font-display font-bold mb-4">
                    {service.title}
                  </h1>
                  
                  <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Star className="w-5 h-5 fill-secondary text-secondary" />
                      <span className="font-semibold text-foreground">
                        {service.average_rating?.toFixed(1) || "New"}
                      </span>
                      <span>({service.total_reviews} reviews)</span>
                    </div>
                    {service.location && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-5 h-5" />
                        <span>{service.location}</span>
                      </div>
                    )}
                    {service.duration_minutes && (
                      <div className="flex items-center gap-1">
                        <Clock className="w-5 h-5" />
                        <span>{formatDuration(service.duration_minutes)}</span>
                      </div>
                    )}
                    {service.max_capacity && (
                      <div className="flex items-center gap-1">
                        <Users className="w-5 h-5" />
                        <span>Up to {service.max_capacity} guests</span>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Description */}
                <div>
                  <h2 className="text-xl font-semibold mb-4">About this experience</h2>
                  <p className="text-muted-foreground whitespace-pre-line">
                    {service.description || service.short_description || "No description available."}
                  </p>
                </div>

                {/* Amenities */}
                {amenities.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h2 className="text-xl font-semibold mb-4">Amenities</h2>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {amenities.map((amenity, index) => (
                          <div key={index} className="flex items-center gap-2 text-muted-foreground">
                            <Check className="w-4 h-4 text-primary" />
                            <span>{amenity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* What's Included / Excluded */}
                {(inclusions.length > 0 || exclusions.length > 0) && (
                  <>
                    <Separator />
                    <div className="grid md:grid-cols-2 gap-8">
                      {inclusions.length > 0 && (
                        <div>
                          <h3 className="font-semibold mb-3 text-primary">What's Included</h3>
                          <ul className="space-y-2">
                            {inclusions.map((item, index) => (
                              <li key={index} className="flex items-center gap-2 text-muted-foreground">
                                <Check className="w-4 h-4 text-primary" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {exclusions.length > 0 && (
                        <div>
                          <h3 className="font-semibold mb-3 text-destructive">What's Not Included</h3>
                          <ul className="space-y-2">
                            {exclusions.map((item, index) => (
                              <li key={index} className="flex items-center gap-2 text-muted-foreground">
                                <X className="w-4 h-4 text-destructive" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Cancellation Policy */}
                {service.cancellation_policy && (
                  <>
                    <Separator />
                    <div>
                      <h2 className="text-xl font-semibold mb-4">Cancellation Policy</h2>
                      <p className="text-muted-foreground">{service.cancellation_policy}</p>
                    </div>
                  </>
                )}

                {/* Business Info */}
                {service.business_profiles && (
                  <>
                    <Separator />
                    <Card>
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          {service.business_profiles.logo_url ? (
                            <img
                              src={service.business_profiles.logo_url}
                              alt={service.business_profiles.business_name}
                              className="w-16 h-16 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-2xl font-bold text-primary">
                                {service.business_profiles.business_name.charAt(0)}
                              </span>
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-lg">
                                {service.business_profiles.business_name}
                              </h3>
                              {service.business_profiles.verification_status === "verified" && (
                                <Badge variant="secondary" className="gap-1">
                                  <Shield className="w-3 h-3" />
                                  Verified
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                              <Star className="w-4 h-4 fill-secondary text-secondary" />
                              <span>{service.business_profiles.average_rating?.toFixed(1) || "New"}</span>
                              <span>({service.business_profiles.total_reviews} reviews)</span>
                            </div>
                            {service.business_profiles.description && (
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {service.business_profiles.description}
                              </p>
                            )}
                          </div>
                          <Button variant="outline" className="gap-2">
                            <MessageCircle className="w-4 h-4" />
                            Contact
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}

                {/* AI Review Summary */}
                {reviews.length >= 2 && (
                  <>
                    <Separator />
                    <ReviewSummaryCard
                      serviceId={id!}
                      businessName={service.business_profiles?.business_name || service.title}
                      reviews={reviews}
                    />
                  </>
                )}

                {/* Reviews */}
                {reviews.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-semibold">Reviews</h2>
                        <Button variant="ghost">See all reviews</Button>
                      </div>
                      <div className="space-y-6">
                        {reviews.map((review) => (
                          <Card key={review.id}>
                            <CardContent className="p-4">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                  <span className="font-semibold text-primary">
                                    {review.customer_name.charAt(0)}
                                  </span>
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium">{review.customer_name}</span>
                                    {review.is_verified && (
                                      <Badge variant="secondary" className="text-xs">Verified</Badge>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`w-3 h-3 ${
                                          i < review.rating
                                            ? "fill-secondary text-secondary"
                                            : "text-muted-foreground"
                                        }`}
                                      />
                                    ))}
                                    <span className="text-xs text-muted-foreground ml-2">
                                      {new Date(review.created_at).toLocaleDateString()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              {review.title && (
                                <h4 className="font-medium mb-1">{review.title}</h4>
                              )}
                              {review.content && (
                                <p className="text-muted-foreground text-sm">{review.content}</p>
                              )}
                              {review.business_response && (
                                <div className="mt-4 p-3 bg-muted rounded-lg">
                                  <p className="text-sm font-medium mb-1">Business Response</p>
                                  <p className="text-sm text-muted-foreground">{review.business_response}</p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Property Q&A */}
                <Separator />
                <PropertyQA serviceId={id!} />
              </div>

              {/* Right Column - Booking Card */}
              <div className="lg:col-span-1">
                <div className="sticky top-24">
                  <Card className="shadow-lg">
                    <CardContent className="p-6">
                      <div className="flex items-baseline gap-2 mb-6">
                        <span className="text-3xl font-bold">
                          {getCurrencySymbol(service.currency)}{service.base_price}
                        </span>
                        <span className="text-muted-foreground">
                          /{service.price_per}
                        </span>
                      </div>

                      {!showBookingForm ? (
                        <>
                          <Button 
                            className="w-full mb-4" 
                            size="lg"
                            onClick={() => setShowBookingForm(true)}
                          >
                            Book Now
                          </Button>
                          <p className="text-center text-sm text-muted-foreground">
                            {service.total_bookings > 0 
                              ? `${service.total_bookings} bookings made`
                              : "Be the first to book!"
                            }
                          </p>
                        </>
                      ) : (
                        <BookingForm 
                          service={service} 
                          onCancel={() => setShowBookingForm(false)}
                        />
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
