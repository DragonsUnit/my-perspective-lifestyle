import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useOutletContext } from "react-router-dom";
import { format, differenceInDays } from "date-fns";
import { Calendar, MapPin, Users, Clock, Plane, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";

interface Booking {
  id: string;
  destination_name: string;
  destination_image: string | null;
  travel_date: string;
  return_date: string;
  adults: number;
  children: number;
  total_price: number;
  status: string;
}

const Upcoming = () => {
  const { user } = useOutletContext<{ user: User | null }>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchUpcomingBookings(user.id);
    }
  }, [user?.id]);

  const fetchUpcomingBookings = async (userId: string) => {
    const today = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("user_id", userId)
      .gte("travel_date", today)
      .in("status", ["pending", "confirmed"])
      .order("travel_date", { ascending: true });

    if (!error && data) {
      setBookings(data);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-foreground mb-1">Upcoming Trips</h1>
        <p className="text-muted-foreground">Your scheduled adventures</p>
      </div>

      {bookings.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl p-12 text-center"
        >
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <Calendar className="w-10 h-10 text-primary" />
          </div>
          <h3 className="font-display font-bold text-xl text-foreground mb-2">No upcoming trips</h3>
          <p className="text-muted-foreground mb-6">Time to plan your next adventure!</p>
          <Link to="/#destinations">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full gradient-primary text-primary-foreground font-bold shadow-glow"
            >
              Explore Destinations <ArrowRight className="w-4 h-4" />
            </motion.button>
          </Link>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking, index) => {
            const daysUntil = differenceInDays(new Date(booking.travel_date), new Date());
            const tripDuration = differenceInDays(new Date(booking.return_date), new Date(booking.travel_date));

            return (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative bg-card border border-border rounded-2xl overflow-hidden group"
              >
                <div className="flex flex-col md:flex-row">
                  {booking.destination_image && (
                    <div className="md:w-72 h-48 md:h-auto overflow-hidden">
                      <img
                        src={booking.destination_image}
                        alt={booking.destination_name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  )}
                  <div className="flex-1 p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary text-primary-foreground text-sm font-medium mb-3">
                          <Clock className="w-4 h-4" />
                          {daysUntil === 0 ? "Today!" : daysUntil === 1 ? "Tomorrow!" : `${daysUntil} days`}
                        </div>
                        <h3 className="font-display font-bold text-xl text-foreground">
                          {booking.destination_name}
                        </h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground mb-1">Departure</p>
                        <p className="font-medium text-foreground flex items-center gap-1">
                          <Plane className="w-4 h-4 text-primary" />
                          {format(new Date(booking.travel_date), "MMM d, yyyy")}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground mb-1">Return</p>
                        <p className="font-medium text-foreground flex items-center gap-1">
                          <Calendar className="w-4 h-4 text-primary" />
                          {format(new Date(booking.return_date), "MMM d, yyyy")}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground mb-1">Duration</p>
                        <p className="font-medium text-foreground flex items-center gap-1">
                          <MapPin className="w-4 h-4 text-primary" />
                          {tripDuration} nights
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground mb-1">Travelers</p>
                        <p className="font-medium text-foreground flex items-center gap-1">
                          <Users className="w-4 h-4 text-primary" />
                          {booking.adults + booking.children} guests
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Upcoming;
