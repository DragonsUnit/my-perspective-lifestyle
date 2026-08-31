import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { format, differenceInDays, isPast, isFuture, isToday } from "date-fns";
import { toast } from "@/hooks/use-toast";
import {
  MapPin, CalendarDays, Users, Clock, Check, ArrowLeft,
  Loader2, CreditCard, Sparkles, Plane, Hotel, Star,
  Phone, Mail, MessageSquare, Shield, AlertCircle, X,
  CheckCircle2, CircleDot, Circle, Timer, Luggage, Coffee
} from "lucide-react";
import FloatingParticles from "@/components/rides/FloatingParticles";
import Seo from "@/components/Seo";

const statusSteps = [
  { key: "pending", label: "Booking Received", icon: CircleDot, description: "Your reservation is being processed" },
  { key: "confirmed", label: "Confirmed", icon: CheckCircle2, description: "Hotel has confirmed your stay" },
  { key: "checked_in", label: "Checked In", icon: Hotel, description: "Welcome! Enjoy your stay" },
  { key: "checked_out", label: "Checked Out", icon: Luggage, description: "Thank you for staying with us" },
];

const statusIndex = (status: string) => {
  const map: Record<string, number> = { pending: 0, confirmed: 1, checked_in: 2, checked_out: 3, cancelled: -1 };
  return map[status] ?? 0;
};

export default function HotelBookingTracker() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [booking, setBooking] = useState<any>(null);
  const [hotel, setHotel] = useState<any>(null);
  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!bookingId || !user) return;

    const fetchBooking = async () => {
      const { data, error } = await supabase
        .from("hotel_bookings")
        .select("*")
        .eq("id", bookingId)
        .eq("user_id", user.id)
        .single();

      if (error || !data) {
        toast({ title: "Booking not found", variant: "destructive" });
        navigate("/dashboard/trips");
        return;
      }
      setBooking(data);

      // Fetch hotel & room in parallel
      const [hotelRes, roomRes] = await Promise.all([
        supabase.from("hotels").select("*").eq("id", data.hotel_id).single(),
        supabase.from("hotel_rooms").select("*").eq("id", data.room_id).single(),
      ]);
      setHotel(hotelRes.data);
      setRoom(roomRes.data);
      setLoading(false);
    };

    fetchBooking();

    // Real-time subscription for booking updates
    const channel = supabase
      .channel(`hotel-booking-${bookingId}`)
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "hotel_bookings",
        filter: `id=eq.${bookingId}`,
      }, (payload) => {
        setBooking(payload.new);
        const newStatus = (payload.new as any).status;
        if (newStatus === "confirmed") {
          toast({ title: "🎉 Booking Confirmed!", description: "Your hotel stay has been confirmed." });
        } else if (newStatus === "checked_in") {
          toast({ title: "🏨 Welcome!", description: "You've been checked in. Enjoy your stay!" });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [bookingId, user]);

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    const { error } = await supabase
      .from("hotel_bookings")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
      .eq("id", booking.id);
    setCancelling(false);
    if (error) {
      toast({ title: "Cancellation failed", variant: "destructive" });
    } else {
      toast({ title: "Booking cancelled" });
      setBooking({ ...booking, status: "cancelled" });
    }
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background">
          <Header />
          <div className="flex items-center justify-center h-[70vh]">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>
              <Hotel className="w-12 h-12 text-primary" />
            </motion.div>
          </div>
        </div>
      </PageTransition>
    );
  }

  if (!booking) return null;

  const currentStep = statusIndex(booking.status);
  const isCancelled = booking.status === "cancelled";
  const checkInDate = new Date(booking.check_in);
  const checkOutDate = new Date(booking.check_out);
  const isActive = isToday(checkInDate) || (isPast(checkInDate) && isFuture(checkOutDate));
  const daysUntil = isFuture(checkInDate) ? differenceInDays(checkInDate, new Date()) : 0;
  const location = hotel ? [hotel.city, hotel.country].filter(Boolean).join(", ") : "";

  return (
    <PageTransition>
      <Seo
        title={hotel?.name ? `Stay at ${hotel.name}` : "Hotel booking"}
        description={`Live status, check-in details and cancellation terms for your booking${location ? ` in ${location}` : ""}.`}
        noindex
      />
      <div className="min-h-screen bg-background">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-24 pb-20">
          {/* Back */}
          <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2 mb-6 text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>

          {/* Hero Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="relative rounded-3xl overflow-hidden mb-8">
            <div className="absolute inset-0">
              {hotel?.cover_image && (
                <img src={hotel.cover_image} alt="" className="w-full h-full object-cover" />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/80 to-primary/60" />
            </div>
            <FloatingParticles count={8} />
            <div className="relative p-8 md:p-10">
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div>
                  <Badge className="bg-background/20 text-primary-foreground border-0 backdrop-blur-sm mb-3">
                    {booking.booking_reference}
                  </Badge>
                  <h1 className="font-display text-2xl md:text-3xl font-bold text-primary-foreground mb-2">
                    {hotel?.name || "Hotel Booking"}
                  </h1>
                  {location && (
                    <p className="flex items-center gap-2 text-primary-foreground/80">
                      <MapPin className="w-4 h-4" /> {location}
                    </p>
                  )}
                </div>
                <motion.div
                  animate={isActive ? { scale: [1, 1.05, 1] } : {}}
                  transition={{ duration: 2, repeat: isActive ? Infinity : 0 }}
                  className={`px-5 py-3 rounded-2xl backdrop-blur-sm font-semibold text-sm ${
                    isCancelled ? "bg-destructive/20 text-destructive" :
                    isActive ? "bg-secondary/20 text-secondary" :
                    "bg-background/20 text-primary-foreground"
                  }`}>
                  {isCancelled ? "Cancelled" :
                   isActive ? "🟢 Active Stay" :
                   daysUntil > 0 ? `${daysUntil} days away` : "Completed"}
                </motion.div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                {[
                  { icon: CalendarDays, label: "Check-in", value: format(checkInDate, "MMM d, yyyy") },
                  { icon: CalendarDays, label: "Check-out", value: format(checkOutDate, "MMM d, yyyy") },
                  { icon: Users, label: "Guests", value: `${booking.guests_adults} adults${booking.guests_children ? ` + ${booking.guests_children} children` : ""}` },
                  { icon: CreditCard, label: "Total", value: `$${booking.total_amount}` },
                ].map((item, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}
                    className="bg-background/10 backdrop-blur-sm rounded-xl p-3">
                    <item.icon className="w-4 h-4 text-primary-foreground/60 mb-1" />
                    <p className="text-[11px] text-primary-foreground/60">{item.label}</p>
                    <p className="text-sm font-semibold text-primary-foreground">{item.value}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Status Tracker */}
          {!isCancelled && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card className="mb-8 overflow-hidden">
                <CardContent className="p-6 md:p-8">
                  <h2 className="font-display text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                    <Timer className="w-5 h-5 text-primary" /> Booking Status
                  </h2>
                  <div className="relative">
                    {/* Progress line */}
                    <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />
                    <motion.div
                      className="absolute left-6 top-0 w-0.5 bg-primary"
                      initial={{ height: 0 }}
                      animate={{ height: `${(currentStep / (statusSteps.length - 1)) * 100}%` }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                    />

                    <div className="space-y-8">
                      {statusSteps.map((step, i) => {
                        const isComplete = i <= currentStep;
                        const isCurrent = i === currentStep;
                        const StepIcon = step.icon;

                        return (
                          <motion.div key={step.key}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.3 + i * 0.15 }}
                            className="relative flex items-start gap-5 pl-0">
                            <motion.div
                              animate={isCurrent ? { scale: [1, 1.2, 1], boxShadow: ["0 0 0 0 hsl(var(--primary)/0)", "0 0 0 8px hsl(var(--primary)/0.15)", "0 0 0 0 hsl(var(--primary)/0)"] } : {}}
                              transition={{ duration: 2, repeat: isCurrent ? Infinity : 0 }}
                              className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-all duration-500 ${
                                isComplete ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "bg-muted text-muted-foreground"
                              }`}>
                              <StepIcon className="w-5 h-5" />
                            </motion.div>
                            <div className="pt-1">
                              <p className={`font-semibold ${isComplete ? "text-foreground" : "text-muted-foreground"}`}>
                                {step.label}
                              </p>
                              <p className="text-sm text-muted-foreground">{step.description}</p>
                              {isCurrent && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="mt-2 text-xs text-primary font-medium flex items-center gap-1">
                                  <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                                    className="w-2 h-2 bg-primary rounded-full" />
                                  Current status
                                </motion.div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Cancelled Banner */}
          {isCancelled && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="mb-8 p-6 rounded-2xl bg-destructive/5 border border-destructive/20">
              <div className="flex items-center gap-3">
                <X className="w-6 h-6 text-destructive" />
                <div>
                  <p className="font-semibold text-foreground">Booking Cancelled</p>
                  <p className="text-sm text-muted-foreground">
                    {booking.cancelled_at && `Cancelled on ${format(new Date(booking.cancelled_at), "MMM d, yyyy")}`}
                    {booking.cancellation_reason && ` — ${booking.cancellation_reason}`}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Room Details */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Hotel className="w-4 h-4 text-primary" /> Room Details
                  </h3>
                  {room ? (
                    <div className="space-y-3">
                      <p className="font-medium text-foreground">{room.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">{room.room_type}</p>
                      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {room.max_guests} guests</span>
                        {room.bed_type && <span>• {room.bed_count}× {room.bed_type}</span>}
                        {room.room_size_sqm && <span>• {room.room_size_sqm}m²</span>}
                      </div>
                      <Separator />
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">${booking.room_price_per_night}/night × {booking.nights} nights</span>
                        <span className="font-semibold text-foreground">${booking.total_amount}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Room information unavailable</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Guest Info */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" /> Guest Information
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {booking.guest_name?.[0] || "?"}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{booking.guest_name}</p>
                        <p className="text-sm text-muted-foreground">{booking.guest_email}</p>
                      </div>
                    </div>
                    {booking.special_requests && (
                      <>
                        <Separator />
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Special Requests</p>
                          <p className="text-sm text-foreground">{booking.special_requests}</p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Hotel Contact & Actions */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="mt-6 flex flex-wrap gap-3">
            {hotel && (
              <Link to={`/hotels/${hotel.id}`}>
                <Button variant="outline" className="gap-2"><Hotel className="w-4 h-4" /> View Hotel</Button>
              </Link>
            )}
            {hotel?.phone && (
              <Button variant="outline" className="gap-2" onClick={() => window.open(`tel:${hotel.phone}`)}>
                <Phone className="w-4 h-4" /> Call Hotel
              </Button>
            )}
            {hotel?.email && (
              <Button variant="outline" className="gap-2" onClick={() => window.open(`mailto:${hotel.email}`)}>
                <Mail className="w-4 h-4" /> Email Hotel
              </Button>
            )}
            {!isCancelled && booking.status === "pending" && (
              <Button variant="destructive" className="gap-2 ml-auto" onClick={handleCancel} disabled={cancelling}>
                {cancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />} Cancel Booking
              </Button>
            )}
          </motion.div>

          {/* AI Tip */}
          {isActive && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="mt-8 p-6 bg-primary/5 rounded-2xl border border-primary/10">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="font-semibold text-foreground">Aero's Tip</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You're currently staying at {hotel?.name}! Don't forget to explore the local area.
                Check the <Link to="/dashboard/map" className="text-primary underline">Travel Map</Link> for nearby restaurants and attractions.
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
