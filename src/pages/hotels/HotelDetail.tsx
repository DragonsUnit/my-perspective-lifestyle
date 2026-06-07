import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { format, differenceInDays } from "date-fns";
import { toast } from "@/hooks/use-toast";
import {
  Star, MapPin, Heart, Share2, ChevronLeft, ChevronRight,
  CalendarDays, Users, Wifi, Car, UtensilsCrossed, Wind,
  Waves, Dumbbell, Coffee, Shield, Clock, Check, X, Sparkles,
  MessageSquare, ArrowLeft, Maximize2, Bed, Ruler, Eye,
  Loader2, CreditCard, Gem, PencilLine
} from "lucide-react";
import { Money } from "@/components/Money";
import { CancellationPolicy, type CancellationPolicyT } from "@/components/CancellationPolicy";
import { VerifiedReviewBadge } from "@/components/VerifiedReviewBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

const DEFAULT_CANCELLATION: CancellationPolicyT = {
  free_until_hours: 48,
  partial_refund_until_hours: 24,
  partial_refund_percent: 50,
  non_refundable_after_hours: 0,
};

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

const getImages = (data: unknown): string[] => {
  if (Array.isArray(data)) return data.filter((x): x is string => typeof x === "string");
  return [];
};

export default function HotelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [hotel, setHotel] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewBreakdown, setReviewBreakdown] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [checkIn, setCheckIn] = useState<Date>();
  const [checkOut, setCheckOut] = useState<Date>();
  const [guests, setGuests] = useState(2);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");

  useEffect(() => {
    if (user) {
      setGuestName(user.user_metadata?.full_name || "");
      setGuestEmail(user.email || "");
    }
  }, [user]);

  const loadHotel = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("hotel-search", {
        body: {
          action: "detail",
          hotelId: id,
          checkIn: checkIn ? format(checkIn, "yyyy-MM-dd") : undefined,
          checkOut: checkOut ? format(checkOut, "yyyy-MM-dd") : undefined,
        },
      });
      if (error) throw error;
      setHotel(data.hotel);
      setRooms(data.rooms || []);
      setReviews(data.reviews || []);
      setReviewBreakdown(data.reviewBreakdown || {});
      if (data.rooms?.length > 0 && !selectedRoom) {
        setSelectedRoom(data.rooms[0].id);
      }
    } catch {
      toast({ title: "Hotel not found", variant: "destructive" });
      navigate("/hotels");
    }
    setLoading(false);
  };

  useEffect(() => { loadHotel(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id, checkIn, checkOut]);

  const handleBooking = async () => {
    if (!user) { toast({ title: "Please log in to book", variant: "destructive" }); navigate("/auth"); return; }
    if (!checkIn || !checkOut || !selectedRoom || !guestName || !guestEmail) {
      toast({ title: "Please fill all required fields", variant: "destructive" }); return;
    }

    setBooking(true);
    const room = rooms.find((r: any) => r.id === selectedRoom);
    if (!room) { setBooking(false); return; }

    const nights = differenceInDays(checkOut, checkIn);
    const pricePerNight = room.computed_price || room.base_price_per_night;
    const total = pricePerNight * nights;

    const { data: bookingData, error } = await supabase.from("hotel_bookings").insert({
      hotel_id: id,
      room_id: selectedRoom,
      user_id: user.id,
      guest_name: guestName,
      guest_email: guestEmail,
      guests_adults: guests,
      special_requests: specialRequests || null,
      check_in: format(checkIn, "yyyy-MM-dd"),
      check_out: format(checkOut, "yyyy-MM-dd"),
      nights,
      room_price_per_night: pricePerNight,
      total_amount: total,
      currency: room.currency || "USD",
      status: "confirmed",
      payment_status: "pending",
      booking_reference: "temp",
    }).select().single();

    setBooking(false);
    if (error) {
      toast({ title: "Booking failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "🎉 Booking Confirmed!", description: `${nights} nights at ${hotel.name}` });
      if (bookingData?.id) {
        navigate(`/hotels/booking/${bookingData.id}`);
      }
    }
  };

  if (loading || !hotel) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background">
          <Header />
          <div className="max-w-7xl mx-auto px-4 pt-28 pb-20">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-muted rounded w-1/3" />
              <div className="aspect-[16/9] bg-muted rounded-2xl" />
              <div className="grid grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="h-40 bg-muted rounded-xl" />)}</div>
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  const images = getImages(hotel.images);
  if (hotel.cover_image && !images.includes(hotel.cover_image)) images.unshift(hotel.cover_image);
  const amenities = getList(hotel.amenities);
  const highlights = getList(hotel.highlights);
  const placeholder = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop";
  const nights = checkIn && checkOut ? differenceInDays(checkOut, checkIn) : 0;
  const activeRoom = rooms.find((r: any) => r.id === selectedRoom);
  const pricePerNight = activeRoom?.computed_price || activeRoom?.base_price_per_night || hotel.min_price_per_night || 0;
  const totalPrice = nights * pricePerNight;
  const location = [hotel.city, hotel.country].filter(Boolean).join(", ");

  const ratingCategories = [
    { label: "Cleanliness", value: reviewBreakdown.cleanliness },
    { label: "Comfort", value: reviewBreakdown.comfort },
    { label: "Location", value: reviewBreakdown.location },
    { label: "Facilities", value: reviewBreakdown.facilities },
    { label: "Staff", value: reviewBreakdown.staff },
    { label: "Value", value: reviewBreakdown.value },
  ];

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />

        {/* Fullscreen Gallery */}
        <AnimatePresence>
          {showGallery && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center" onClick={() => setShowGallery(false)}>
              <button onClick={() => setShowGallery(false)} className="absolute top-6 right-6 text-primary-foreground/70 hover:text-primary-foreground z-10"><X className="w-8 h-8" /></button>
              {images.length > 1 && <>
                <button onClick={(e) => { e.stopPropagation(); setSelectedImage((selectedImage - 1 + images.length) % images.length); }}
                  className="absolute left-4 text-primary-foreground/70 hover:text-primary-foreground z-10"><ChevronLeft className="w-10 h-10" /></button>
                <button onClick={(e) => { e.stopPropagation(); setSelectedImage((selectedImage + 1) % images.length); }}
                  className="absolute right-4 text-primary-foreground/70 hover:text-primary-foreground z-10"><ChevronRight className="w-10 h-10" /></button>
              </>}
              <img src={images[selectedImage] || placeholder} alt="" className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg" onClick={e => e.stopPropagation()} />
              <div className="absolute bottom-6 text-primary-foreground/60 text-sm">{selectedImage + 1} / {images.length || 1}</div>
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
                <img src={images[0] || placeholder} alt={hotel.name} className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500" />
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
            {/* LEFT: Details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Title */}
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <Badge className="bg-primary/10 text-primary border-primary/20 capitalize">{hotel.hotel_type}</Badge>
                  {hotel.verified && <Badge className="bg-primary/10 text-primary border-primary/20"><Shield className="w-3 h-3 mr-1" /> Verified</Badge>}
                  {hotel.is_hidden_gem && <Badge className="bg-secondary/10 text-secondary border-secondary/20"><Gem className="w-3 h-3 mr-1" /> Hidden Gem</Badge>}
                  {hotel.star_rating > 0 && (
                    <div className="flex gap-0.5">{[...Array(hotel.star_rating)].map((_, i) => <Star key={i} className="w-4 h-4 text-secondary fill-secondary" />)}</div>
                  )}
                </div>
                <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">{hotel.name}</h1>
                <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                  {location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-secondary" />{location}</span>}
                  {hotel.average_rating > 0 && <span className="flex items-center gap-1"><Star className="w-4 h-4 text-secondary fill-secondary" />{Number(hotel.average_rating).toFixed(1)} ({hotel.total_reviews} reviews)</span>}
                  {hotel.total_bookings > 0 && <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{hotel.total_bookings} bookings</span>}
                </div>
              </div>

              <Separator />

              {/* Description */}
              <div>
                <h2 className="font-display text-xl font-semibold text-foreground mb-3">About this property</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{hotel.description || hotel.short_description || "No description available."}</p>
              </div>

              {/* Highlights */}
              {highlights.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {highlights.map((h, i) => (
                    <Badge key={i} variant="outline" className="px-3 py-1.5 text-sm"><Sparkles className="w-3 h-3 mr-1.5 text-secondary" />{h}</Badge>
                  ))}
                </div>
              )}

              {/* Amenities */}
              {amenities.length > 0 && (
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground mb-4">Amenities</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {amenities.map((a, i) => {
                      const Icon = amenityIcons[a] || Check;
                      return (
                        <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }}
                          className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border">
                          <Icon className="w-5 h-5 text-primary flex-shrink-0" />
                          <span className="text-sm text-foreground">{a}</span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Policies */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-muted/50 rounded-xl border border-border">
                  <p className="text-sm font-medium text-foreground mb-1">Check-in</p>
                  <p className="text-muted-foreground text-sm">{hotel.check_in_time || "14:00"}</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-xl border border-border">
                  <p className="text-sm font-medium text-foreground mb-1">Check-out</p>
                  <p className="text-muted-foreground text-sm">{hotel.check_out_time || "11:00"}</p>
                </div>
                <div className="md:col-span-2">
                  <CancellationPolicy
                    policy={(activeRoom?.cancellation_policy as CancellationPolicyT) || DEFAULT_CANCELLATION}
                    checkInDate={checkIn}
                  />
                </div>
                {hotel.cancellation_policy && typeof hotel.cancellation_policy === "string" && (
                  <div className="p-4 bg-muted/50 rounded-xl border border-border md:col-span-2">
                    <p className="text-sm font-medium text-foreground mb-1 flex items-center gap-2"><Shield className="w-4 h-4 text-primary" /> Property notes</p>
                    <p className="text-muted-foreground text-sm">{hotel.cancellation_policy}</p>
                  </div>
                )}
              </div>

              {/* ROOM TYPES */}
              {rooms.length > 0 && (
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground mb-4">Available Rooms</h2>
                  <div className="space-y-4">
                    {rooms.map((room: any, i: number) => {
                      const roomImages = getImages(room.images);
                      const roomAmenities = getList(room.amenities);
                      const isSelected = selectedRoom === room.id;
                      const price = room.computed_price || room.base_price_per_night;

                      return (
                        <motion.div key={room.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                          onClick={() => setSelectedRoom(room.id)}
                          className={`p-5 rounded-2xl border cursor-pointer transition-all duration-300 ${
                            isSelected ? "border-primary bg-primary/5 shadow-lg shadow-primary/10" : "border-border bg-card hover:border-primary/30"
                          }`}>
                          <div className="flex flex-col md:flex-row gap-4">
                            {roomImages.length > 0 && (
                              <div className="w-full md:w-48 h-32 rounded-xl overflow-hidden flex-shrink-0">
                                <img src={roomImages[0]} alt={room.name} className="w-full h-full object-cover" />
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="font-semibold text-foreground text-lg">{room.name}</h3>
                                  <p className="text-sm text-muted-foreground capitalize">{room.room_type}</p>
                                </div>
                                <div className="text-right">
                                  <Money amount={price} from={room.currency || "USD"} className="text-2xl font-bold text-foreground" />
                                  <span className="text-sm text-muted-foreground"> / night</span>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-3 mt-3 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {room.max_guests} guests</span>
                                <span className="flex items-center gap-1"><Bed className="w-4 h-4" /> {room.bed_count}× {room.bed_type}</span>
                                {room.room_size_sqm && <span className="flex items-center gap-1"><Ruler className="w-4 h-4" /> {room.room_size_sqm}m²</span>}
                                {room.view_type && <span className="flex items-center gap-1"><Eye className="w-4 h-4" /> {room.view_type}</span>}
                              </div>

                              {roomAmenities.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-3">
                                  {roomAmenities.slice(0, 5).map((a, j) => (
                                    <span key={j} className="text-xs px-2.5 py-1 bg-muted rounded-full text-muted-foreground">{a}</span>
                                  ))}
                                </div>
                              )}

                              {room.is_available === false && (
                                <Badge variant="destructive" className="mt-2">Not available for selected dates</Badge>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* REVIEWS */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-semibold text-foreground flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" /> Guest Reviews ({reviews.length})
                  </h2>
                  <WriteReviewButton hotelId={hotel.id} onSubmitted={loadHotel} />
                </div>

                {reviews.length > 0 ? (
                  <>
                    {/* Rating Breakdown (Booking.com style) */}
                    <div className="p-5 bg-card rounded-2xl border border-border mb-6">
                      <div className="flex items-start gap-6 flex-wrap">
                        <div className="text-center px-4">
                          <div className="text-5xl font-bold text-foreground">{Number(hotel.average_rating).toFixed(1)}</div>
                          <div className="text-sm text-muted-foreground mt-1">{hotel.total_reviews} reviews</div>
                        </div>
                        <div className="flex-1 grid grid-cols-2 gap-3 min-w-[280px]">
                          {ratingCategories.map(cat => (
                            <div key={cat.label} className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground w-20">{cat.label}</span>
                              <Progress value={(cat.value / 10) * 100} className="h-2 flex-1" />
                              <span className="text-xs font-medium text-foreground w-6">{cat.value || "–"}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {reviews.map((rev: any) => (
                        <motion.div key={rev.id} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                          className="p-4 bg-card rounded-xl border border-border">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                                {rev.guest_name?.[0] || "?"}
                              </div>
                            <div>
                              <p className="font-medium text-foreground text-sm flex items-center gap-2">
                                {rev.guest_name}
                                {rev.is_verified && <VerifiedReviewBadge stayDate={rev.created_at} />}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span>{format(new Date(rev.created_at), "MMM d, yyyy")}</span>
                                {rev.trip_type && <Badge variant="outline" className="text-xs py-0">{rev.trip_type}</Badge>}
                              </div>
                            </div>
                          </div>
                          <div className="bg-primary text-primary-foreground rounded-lg px-3 py-1.5 text-sm font-bold">{Number(rev.overall_rating).toFixed(1)}</div>
                        </div>
                        {rev.title && <p className="font-medium text-foreground mb-2">{rev.title}</p>}
                          {rev.positive_comment && (
                            <div className="flex gap-2 mb-2"><span className="text-primary font-bold">+</span><p className="text-sm text-muted-foreground">{rev.positive_comment}</p></div>
                          )}
                          {rev.negative_comment && (
                            <div className="flex gap-2"><span className="text-destructive font-bold">−</span><p className="text-sm text-muted-foreground">{rev.negative_comment}</p></div>
                          )}
                          {rev.hotel_response && (
                            <div className="mt-3 ml-4 pl-4 border-l-2 border-primary/20">
                              <p className="text-xs font-medium text-primary mb-1">Property response</p>
                              <p className="text-sm text-muted-foreground">{rev.hotel_response}</p>
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-10 bg-card rounded-xl border border-border">
                    <MessageSquare className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground">No reviews yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Booking Card */}
            <div className="lg:col-span-1">
              <div className="sticky top-28 bg-card rounded-2xl border border-border p-6 shadow-lg space-y-5">
                <div className="flex items-baseline gap-2">
                  <Money amount={pricePerNight} from={activeRoom?.currency || "USD"} className="text-3xl font-bold text-foreground" />
                  <span className="text-muted-foreground">/ night</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2 h-12 text-sm">
                        <CalendarDays className="w-4 h-4" />{checkIn ? format(checkIn, "MMM d") : "Check-in"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={checkIn} onSelect={setCheckIn} /></PopoverContent>
                  </Popover>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start gap-2 h-12 text-sm">
                        <CalendarDays className="w-4 h-4" />{checkOut ? format(checkOut, "MMM d") : "Check-out"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={checkOut} onSelect={setCheckOut} disabled={d => checkIn ? d < checkIn : false} /></PopoverContent>
                  </Popover>
                </div>

                <div className="flex items-center justify-between p-3 border border-border rounded-xl">
                  <div className="flex items-center gap-2 text-sm"><Users className="w-4 h-4 text-muted-foreground" /> Guests</div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setGuests(Math.max(1, guests - 1))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/10">−</button>
                    <span className="font-medium w-4 text-center">{guests}</span>
                    <button onClick={() => setGuests(Math.min(10, guests + 1))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/10">+</button>
                  </div>
                </div>

                {/* Guest Details */}
                <div className="space-y-3">
                  <Input placeholder="Full name *" value={guestName} onChange={e => setGuestName(e.target.value)} className="h-11" />
                  <Input placeholder="Email *" type="email" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} className="h-11" />
                  <Textarea placeholder="Special requests (optional)" value={specialRequests} onChange={e => setSpecialRequests(e.target.value)} rows={2} />
                </div>

                {/* Price Breakdown */}
                {nights > 0 && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span><Money amount={pricePerNight} from={activeRoom?.currency || "USD"} /> × {nights} nights</span>
                      <Money amount={totalPrice} from={activeRoom?.currency || "USD"} />
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold text-foreground text-base">
                      <span>Total</span>
                      <Money amount={totalPrice} from={activeRoom?.currency || "USD"} />
                    </div>
                  </div>
                )}

                <Button className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/90 gap-2"
                  disabled={!checkIn || !checkOut || nights <= 0 || booking || !guestName || !guestEmail}
                  onClick={handleBooking}>
                  {booking ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                  {nights > 0 ? <>Reserve · <Money amount={totalPrice} from={activeRoom?.currency || "USD"} /></> : "Select dates to book"}
                </Button>

                <p className="text-xs text-muted-foreground text-center">Free cancellation • Instant confirmation</p>

                {/* AI Tip */}
                <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">Aero's Insight</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {hotel.average_rating >= 4.5
                      ? "This property is a top-rated favorite among travelers. Guests consistently praise the exceptional service."
                      : hotel.is_hidden_gem
                        ? "You've found a hidden gem! This authentic local stay offers a unique experience off the beaten path."
                        : "A great choice for your trip. The property offers good value and comfortable accommodations."}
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

// -- Inline write-verified-review dialog ---------------------------------
function WriteReviewButton({ hotelId, onSubmitted }: { hotelId: string; onSubmitted: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [overall, setOverall] = useState(8);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;

  const submit = async () => {
    if (!title.trim() || !content.trim()) {
      toast({ title: "Add a title and your thoughts", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.functions.invoke("submit-verified-review", {
      body: { hotel_id: hotelId, overall_rating: overall, title, content },
    });
    setSubmitting(false);
    if (error || (data as any)?.error) {
      toast({
        title: "Couldn't submit review",
        description: (data as any)?.error || error?.message || "Only verified guests can review.",
        variant: "destructive",
      });
      return;
    }
    toast({ title: "✓ Verified review posted" });
    setOpen(false);
    setTitle(""); setContent("");
    onSubmitted();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2"><PencilLine className="w-4 h-4" /> Write a review</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verified guest review</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="text-xs text-muted-foreground">Overall rating: <span className="font-semibold text-foreground">{overall} / 10</span></Label>
            <input type="range" min={1} max={10} value={overall} onChange={e => setOverall(Number(e.target.value))} className="w-full accent-primary" />
          </div>
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="A great stay" maxLength={120} />
          </div>
          <div className="space-y-1.5">
            <Label>Your review</Label>
            <Textarea value={content} onChange={e => setContent(e.target.value)} rows={4} placeholder="What stood out?" maxLength={4000} />
          </div>
          <p className="text-xs text-muted-foreground">Only travelers with a completed booking at this property can post a verified review.</p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Post review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
