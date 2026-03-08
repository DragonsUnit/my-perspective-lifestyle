import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { format, differenceInDays } from "date-fns";
import { toast } from "@/hooks/use-toast";
import {
  Star, MapPin, Heart, Share2, ChevronLeft, ChevronRight,
  CalendarDays, Users, Wifi, Car, UtensilsCrossed, Wind,
  Waves, Dumbbell, Coffee, Shield, Clock, Check, X, Sparkles,
  MessageSquare, ThumbsUp, ArrowLeft, Maximize2
} from "lucide-react";

interface HotelData {
  id: string;
  title: string;
  description: string | null;
  short_description: string | null;
  category: string;
  subcategory: string | null;
  base_price: number;
  currency: string;
  price_per: string;
  images: unknown;
  amenities: unknown;
  inclusions: unknown;
  exclusions: unknown;
  average_rating: number | null;
  total_reviews: number;
  total_bookings: number;
  location: string | null;
  max_capacity: number | null;
  base_occupancy: number | null;
  extra_person_charge: number | null;
  cancellation_policy: string | null;
  business_profiles: {
    id: string;
    business_name: string;
    logo_url: string | null;
    verification_status?: string;
    description?: string | null;
  } | null;
}

interface Review {
  id: string;
  customer_name: string;
  rating: number;
  content: string | null;
  title: string | null;
  created_at: string;
  business_response: string | null;
  is_verified: boolean;
}

const amenityIcons: Record<string, typeof Wifi> = {
  "WiFi": Wifi, "Free WiFi": Wifi, "Parking": Car, "Free Parking": Car,
  "Restaurant": UtensilsCrossed, "Dining": UtensilsCrossed, "AC": Wind, "Air Conditioning": Wind,
  "Pool": Waves, "Swimming Pool": Waves, "Gym": Dumbbell, "Fitness Center": Dumbbell,
  "Breakfast": Coffee, "Free Breakfast": Coffee, "Security": Shield, "24/7 Security": Shield,
};

const getList = (data: unknown): string[] => {
  if (Array.isArray(data)) return data.filter((x): x is string => typeof x === "string");
  return [];
};

export default function HotelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hotel, setHotel] = useState<HotelData | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [checkIn, setCheckIn] = useState<Date>();
  const [checkOut, setCheckOut] = useState<Date>();
  const [guests, setGuests] = useState(2);

  useEffect(() => {
    if (!id) return;
    const fetchHotel = async () => {
      const { data, error } = await supabase
        .from("business_services")
        .select("*, business_profiles(id, business_name, logo_url, verification_status, description)")
        .eq("id", id)
        .single();

      if (error || !data) {
        toast({ title: "Hotel not found", variant: "destructive" });
        navigate("/hotels");
        return;
      }
      setHotel(data as unknown as HotelData);

      // Fetch reviews
      if (data.business_profiles) {
        const { data: revs } = await supabase
          .from("business_reviews")
          .select("*")
          .eq("service_id", id)
          .order("created_at", { ascending: false })
          .limit(10);
        setReviews((revs as Review[]) || []);
      }
      setLoading(false);
    };
    fetchHotel();
  }, [id, navigate]);

  if (loading || !hotel) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background">
          <Header />
          <div className="max-w-7xl mx-auto px-4 pt-28 pb-20">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-muted rounded w-1/3" />
              <div className="aspect-[16/9] bg-muted rounded-2xl" />
              <div className="grid grid-cols-3 gap-4">
                <div className="h-40 bg-muted rounded-xl" />
                <div className="h-40 bg-muted rounded-xl" />
                <div className="h-40 bg-muted rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  const images = getList(hotel.images);
  const amenities = getList(hotel.amenities);
  const inclusions = getList(hotel.inclusions);
  const exclusions = getList(hotel.exclusions);
  const placeholder = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop";
  const nights = checkIn && checkOut ? differenceInDays(checkOut, checkIn) : 0;
  const baseTotal = nights * hotel.base_price;
  const extraGuests = Math.max(0, guests - (hotel.base_occupancy || 2));
  const extraCharge = extraGuests * (hotel.extra_person_charge || 0) * nights;
  const totalPrice = baseTotal + extraCharge;

  const ratingDist = [5, 4, 3, 2, 1].map(r => ({
    stars: r,
    count: reviews.filter(rev => rev.rating === r).length,
    pct: reviews.length > 0 ? (reviews.filter(rev => rev.rating === r).length / reviews.length) * 100 : 0,
  }));

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />

        {/* Fullscreen Gallery Modal */}
        <AnimatePresence>
          {showGallery && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
              onClick={() => setShowGallery(false)}
            >
              <button onClick={() => setShowGallery(false)} className="absolute top-6 right-6 text-white/70 hover:text-white z-10"><X className="w-8 h-8" /></button>
              <button onClick={(e) => { e.stopPropagation(); setSelectedImage((selectedImage - 1 + images.length) % images.length); }}
                className="absolute left-4 text-white/70 hover:text-white z-10"><ChevronLeft className="w-10 h-10" /></button>
              <img src={images[selectedImage] || placeholder} alt="" className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg" onClick={e => e.stopPropagation()} />
              <button onClick={(e) => { e.stopPropagation(); setSelectedImage((selectedImage + 1) % images.length); }}
                className="absolute right-4 text-white/70 hover:text-white z-10"><ChevronRight className="w-10 h-10" /></button>
              <div className="absolute bottom-6 text-white/60 text-sm">{selectedImage + 1} / {images.length || 1}</div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-20">
          {/* Back + Actions */}
          <div className="flex items-center justify-between mb-6">
            <Button variant="ghost" onClick={() => navigate("/hotels")} className="gap-2 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" /> Back to stays
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" onClick={() => setIsFavorite(!isFavorite)}>
                <Heart className={`w-4 h-4 ${isFavorite ? "fill-accent text-accent" : ""}`} />
              </Button>
              <Button variant="outline" size="icon"><Share2 className="w-4 h-4" /></Button>
            </div>
          </div>

          {/* Image Gallery */}
          <div className="mb-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-2xl overflow-hidden cursor-pointer" onClick={() => setShowGallery(true)}>
              <div className="md:col-span-2 md:row-span-2 relative aspect-[4/3] md:aspect-auto">
                <img src={images[0] || placeholder} alt={hotel.title} className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500" />
                <div className="absolute bottom-3 right-3 bg-background/80 backdrop-blur-sm rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <Maximize2 className="w-3.5 h-3.5" /> {images.length || 1} photos
                </div>
              </div>
              {images.slice(1, 5).map((img, i) => (
                <div key={i} className="hidden md:block aspect-[4/3] overflow-hidden">
                  <img src={img} alt="" className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left: Details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Title */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge className="bg-primary/10 text-primary border-primary/20">{hotel.subcategory || hotel.category}</Badge>
                  {hotel.business_profiles?.verification_status === "verified" && (
                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20"><Shield className="w-3 h-3 mr-1" /> Verified</Badge>
                  )}
                </div>
                <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">{hotel.title}</h1>
                <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                  {hotel.location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{hotel.location}</span>}
                  {hotel.average_rating && hotel.average_rating > 0 && (
                    <span className="flex items-center gap-1"><Star className="w-4 h-4 text-secondary fill-secondary" />{hotel.average_rating.toFixed(1)} ({hotel.total_reviews} reviews)</span>
                  )}
                  {hotel.total_bookings > 0 && <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{hotel.total_bookings} bookings</span>}
                </div>
              </div>

              <Separator />

              {/* Host */}
              {hotel.business_profiles && (
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                    {hotel.business_profiles.logo_url ? (
                      <img src={hotel.business_profiles.logo_url} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : hotel.business_profiles.business_name[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Hosted by {hotel.business_profiles.business_name}</p>
                    {hotel.business_profiles.description && (
                      <p className="text-sm text-muted-foreground line-clamp-1">{hotel.business_profiles.description}</p>
                    )}
                  </div>
                </div>
              )}

              <Separator />

              {/* Description */}
              <div>
                <h2 className="font-display text-xl font-semibold text-foreground mb-3">About this stay</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{hotel.description || hotel.short_description || "No description available."}</p>
              </div>

              {/* Amenities */}
              {amenities.length > 0 && (
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground mb-4">Amenities</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {amenities.map((a, i) => {
                      const Icon = amenityIcons[a] || Check;
                      return (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border">
                          <Icon className="w-5 h-5 text-primary flex-shrink-0" />
                          <span className="text-sm text-foreground">{a}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Inclusions / Exclusions */}
              {(inclusions.length > 0 || exclusions.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {inclusions.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-foreground mb-3">What's included</h3>
                      <ul className="space-y-2">
                        {inclusions.map((item, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="w-4 h-4 text-green-500" />{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {exclusions.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-foreground mb-3">Not included</h3>
                      <ul className="space-y-2">
                        {exclusions.map((item, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground"><X className="w-4 h-4 text-destructive" />{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Cancellation */}
              {hotel.cancellation_policy && (
                <div className="p-4 bg-muted/50 rounded-xl border border-border">
                  <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2"><Shield className="w-4 h-4 text-primary" /> Cancellation Policy</h3>
                  <p className="text-sm text-muted-foreground">{hotel.cancellation_policy}</p>
                </div>
              )}

              {/* Reviews */}
              <div>
                <h2 className="font-display text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" /> Reviews ({reviews.length})
                </h2>

                {reviews.length > 0 ? (
                  <>
                    {/* Rating Summary */}
                    <div className="flex items-start gap-8 mb-6 p-5 bg-card rounded-xl border border-border">
                      <div className="text-center">
                        <div className="text-4xl font-bold text-foreground">{hotel.average_rating?.toFixed(1) || "–"}</div>
                        <div className="flex gap-0.5 mt-1">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star key={s} className={`w-4 h-4 ${s <= (hotel.average_rating || 0) ? "text-secondary fill-secondary" : "text-border"}`} />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{hotel.total_reviews} reviews</p>
                      </div>
                      <div className="flex-1 space-y-1.5">
                        {ratingDist.map(r => (
                          <div key={r.stars} className="flex items-center gap-2">
                            <span className="text-xs w-3 text-muted-foreground">{r.stars}</span>
                            <Progress value={r.pct} className="h-2 flex-1" />
                            <span className="text-xs w-6 text-muted-foreground text-right">{r.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Review Cards */}
                    <div className="space-y-4">
                      {reviews.map(rev => (
                        <div key={rev.id} className="p-4 bg-card rounded-xl border border-border">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                                {rev.customer_name[0]}
                              </div>
                              <div>
                                <p className="font-medium text-foreground text-sm">{rev.customer_name}</p>
                                <p className="text-xs text-muted-foreground">{format(new Date(rev.created_at), "MMM d, yyyy")}</p>
                              </div>
                            </div>
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star key={s} className={`w-3.5 h-3.5 ${s <= rev.rating ? "text-secondary fill-secondary" : "text-border"}`} />
                              ))}
                            </div>
                          </div>
                          {rev.title && <p className="font-medium text-foreground text-sm mb-1">{rev.title}</p>}
                          {rev.content && <p className="text-sm text-muted-foreground">{rev.content}</p>}
                          {rev.business_response && (
                            <div className="mt-3 ml-4 pl-4 border-l-2 border-primary/20">
                              <p className="text-xs font-medium text-primary mb-1">Host response</p>
                              <p className="text-sm text-muted-foreground">{rev.business_response}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-10 bg-card rounded-xl border border-border">
                    <MessageSquare className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground">No reviews yet. Be the first!</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Booking Card */}
            <div className="lg:col-span-1">
              <div className="sticky top-28 bg-card rounded-2xl border border-border p-6 shadow-lg">
                <div className="flex items-baseline gap-2 mb-5">
                  <span className="text-3xl font-bold text-foreground">${hotel.base_price}</span>
                  <span className="text-muted-foreground">/ {hotel.price_per}</span>
                </div>

                {/* Date Pickers */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2 h-12 text-sm">
                        <CalendarDays className="w-4 h-4" />
                        {checkIn ? format(checkIn, "MMM d") : "Check-in"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={checkIn} onSelect={setCheckIn} /></PopoverContent>
                  </Popover>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2 h-12 text-sm">
                        <CalendarDays className="w-4 h-4" />
                        {checkOut ? format(checkOut, "MMM d") : "Check-out"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={checkOut} onSelect={setCheckOut} disabled={d => checkIn ? d < checkIn : false} /></PopoverContent>
                  </Popover>
                </div>

                {/* Guests */}
                <div className="flex items-center justify-between p-3 border border-border rounded-xl mb-5">
                  <div className="flex items-center gap-2 text-sm"><Users className="w-4 h-4 text-muted-foreground" /> Guests</div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setGuests(Math.max(1, guests - 1))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/10">−</button>
                    <span className="font-medium w-4 text-center">{guests}</span>
                    <button onClick={() => setGuests(Math.min(hotel.max_capacity || 10, guests + 1))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/10">+</button>
                  </div>
                </div>

                {/* Price Breakdown */}
                {nights > 0 && (
                  <div className="space-y-2 mb-5 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span>${hotel.base_price} × {nights} nights</span>
                      <span>${baseTotal}</span>
                    </div>
                    {extraCharge > 0 && (
                      <div className="flex justify-between text-muted-foreground">
                        <span>Extra guests ({extraGuests})</span>
                        <span>${extraCharge}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between font-semibold text-foreground text-base">
                      <span>Total</span>
                      <span>${totalPrice}</span>
                    </div>
                  </div>
                )}

                <Button className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/90" disabled={!checkIn || !checkOut || nights <= 0}
                  onClick={() => {
                    toast({ title: "Booking initiated!", description: `${nights} nights at ${hotel.title}` });
                    navigate(`/services/${hotel.id}`);
                  }}
                >
                  {nights > 0 ? `Reserve · $${totalPrice}` : "Select dates to book"}
                </Button>

                <p className="text-xs text-muted-foreground text-center mt-3">You won't be charged yet</p>

                {/* AI Tip */}
                <div className="mt-5 p-4 bg-primary/5 rounded-xl border border-primary/10">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">Aero's Tip</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    This property is popular for {hotel.subcategory?.toLowerCase() || "relaxation"} seekers. 
                    {hotel.average_rating && hotel.average_rating >= 4.5 ? " Guests love the exceptional service and ambiance." : " A great choice for your trip!"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
