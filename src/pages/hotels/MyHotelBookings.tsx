import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, isFuture, isPast } from "date-fns";
import {
  Hotel, CalendarDays, MapPin, ArrowRight, Clock,
  CheckCircle2, X, Loader2, Luggage, Star
} from "lucide-react";
import { Money } from "@/components/Money";
import Seo from "@/components/Seo";

const statusConfig: Record<string, { color: string; icon: typeof Hotel; label: string }> = {
  pending: { color: "bg-secondary/10 text-secondary border-secondary/20", icon: Clock, label: "Pending" },
  confirmed: { color: "bg-primary/10 text-primary border-primary/20", icon: CheckCircle2, label: "Confirmed" },
  checked_in: { color: "bg-green-500/10 text-green-600 border-green-500/20", icon: Hotel, label: "Checked In" },
  checked_out: { color: "bg-muted text-muted-foreground border-border", icon: Luggage, label: "Completed" },
  cancelled: { color: "bg-destructive/10 text-destructive border-destructive/20", icon: X, label: "Cancelled" },
};

export default function MyHotelBookings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<any[]>([]);
  const [hotels, setHotels] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("upcoming");

  useEffect(() => {
    if (!user) return;

    const fetch = async () => {
      const { data } = await supabase
        .from("hotel_bookings")
        .select("*")
        .eq("user_id", user.id)
        .order("check_in", { ascending: false });

      if (data && data.length > 0) {
        setBookings(data);
        // Fetch hotel info for all bookings
        const hotelIds = [...new Set(data.map(b => b.hotel_id))];
        const { data: hotelData } = await supabase
          .from("hotels")
          .select("id, name, city, country, cover_image, average_rating")
          .in("id", hotelIds);
        
        const map: Record<string, any> = {};
        (hotelData || []).forEach(h => { map[h.id] = h; });
        setHotels(map);
      }
      setLoading(false);
    };

    fetch();

    // Real-time updates
    const channel = supabase
      .channel("my-hotel-bookings")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "hotel_bookings",
        filter: `user_id=eq.${user.id}`,
      }, () => { fetch(); })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const filtered = bookings.filter(b => {
    if (tab === "upcoming") return ["pending", "confirmed"].includes(b.status) && isFuture(new Date(b.check_in));
    if (tab === "active") return b.status === "checked_in" || (b.status === "confirmed" && !isFuture(new Date(b.check_in)) && isFuture(new Date(b.check_out)));
    if (tab === "past") return ["checked_out"].includes(b.status) || isPast(new Date(b.check_out));
    if (tab === "cancelled") return b.status === "cancelled";
    return true;
  });

  if (!user) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background">
          <Header />
          <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
            <Hotel className="w-16 h-16 text-muted-foreground/30" />
            <p className="text-muted-foreground">Please log in to view your bookings</p>
            <Button onClick={() => navigate("/auth")}>Sign In</Button>
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <Seo
        title="My Hotel Bookings"
        description="Track your upcoming and past hotel stays, cancellation windows and totals."
        path="/hotels/bookings"
        noindex
      />
      <div className="min-h-screen bg-background">
        <Header />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-20">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-display text-3xl font-bold text-foreground mb-2">My Hotel Bookings</h1>
            <p className="text-muted-foreground mb-6">Track and manage all your stays</p>
          </motion.div>

          <Tabs value={tab} onValueChange={setTab} className="mb-8">
            <TabsList className="grid w-full grid-cols-4 max-w-md">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
              <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
            </TabsList>
          </Tabs>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-center py-20">
              <Hotel className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-lg font-medium text-foreground mb-2">No {tab} bookings</p>
              <p className="text-muted-foreground mb-6">
                {tab === "upcoming" ? "Browse hotels to find your perfect stay" : "Nothing here yet"}
              </p>
              {tab === "upcoming" && (
                <Link to="/hotels"><Button className="gap-2"><Hotel className="w-4 h-4" /> Browse Hotels</Button></Link>
              )}
            </motion.div>
          ) : (
            <motion.div initial="hidden" animate="visible"
              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
              className="space-y-4">
              <AnimatePresence mode="popLayout">
                {filtered.map((booking) => {
                  const hotel = hotels[booking.hotel_id];
                  const config = statusConfig[booking.status] || statusConfig.pending;
                  const StatusIcon = config.icon;
                  const location = hotel ? [hotel.city, hotel.country].filter(Boolean).join(", ") : "";

                  return (
                    <motion.div key={booking.id}
                      variants={{
                        hidden: { opacity: 0, y: 20, scale: 0.97 },
                        visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5 } },
                      }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={{ y: -2, boxShadow: "0 8px 30px -10px hsl(var(--primary) / 0.12)" }}
                      className="group bg-card rounded-2xl border border-border overflow-hidden cursor-pointer transition-colors hover:border-primary/30"
                      onClick={() => navigate(`/hotels/booking/${booking.id}`)}>
                      <div className="flex flex-col sm:flex-row">
                        {/* Image */}
                        <div className="sm:w-48 h-40 sm:h-auto overflow-hidden shrink-0 relative">
                          <img
                            src={hotel?.cover_image || "/placeholder.svg"}
                            alt={hotel?.name || "Hotel"}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                          <div className="absolute top-3 left-3">
                            <Badge className={`${config.color} border text-xs gap-1`}>
                              <StatusIcon className="w-3 h-3" /> {config.label}
                            </Badge>
                          </div>
                        </div>

                        {/* Info */}
                        <div className="flex-1 p-5 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">{booking.booking_reference}</p>
                                <h3 className="font-display font-bold text-foreground text-lg group-hover:text-primary transition-colors">
                                  {hotel?.name || "Hotel"}
                                </h3>
                                {location && (
                                  <p className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
                                    <MapPin className="w-3.5 h-3.5" /> {location}
                                  </p>
                                )}
                              </div>
                              {hotel?.average_rating > 0 && (
                                <div className="flex items-center gap-1 bg-primary/10 rounded-lg px-2 py-1">
                                  <Star className="w-3.5 h-3.5 text-secondary fill-secondary" />
                                  <span className="text-xs font-bold">{Number(hotel.average_rating).toFixed(1)}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
                            <div className="flex gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <CalendarDays className="w-3.5 h-3.5" />
                                {format(new Date(booking.check_in), "MMM d")} – {format(new Date(booking.check_out), "MMM d")}
                              </span>
                              <span>{booking.nights} nights</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Money amount={Number(booking.total_amount) || 0} from={booking.currency || "USD"} className="font-bold text-foreground" />
                              <ArrowRight className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
