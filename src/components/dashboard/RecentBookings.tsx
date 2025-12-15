import { motion } from "framer-motion";
import { format } from "date-fns";
import { Calendar, Users, DollarSign, Clock, CheckCircle, XCircle, Plane, ChevronRight, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface Booking {
  id: string;
  destination_name: string;
  destination_image: string | null;
  travel_date: string;
  return_date: string;
  adults: number;
  children: number;
  extras: string[];
  total_price: number;
  status: string;
  created_at: string;
}

interface RecentBookingsProps {
  bookings: Booking[];
  onSelect: (booking: Booking) => void;
}

const statusConfig = {
  pending: { icon: Clock, color: "text-yellow-500", bg: "bg-yellow-500/10" },
  confirmed: { icon: CheckCircle, color: "text-green-500", bg: "bg-green-500/10" },
  cancelled: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10" },
  completed: { icon: Plane, color: "text-primary", bg: "bg-primary/10" },
};

export const RecentBookings = ({ bookings, onSelect }: RecentBookingsProps) => {
  if (bookings.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-card border border-border rounded-2xl p-12 text-center"
      >
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
          <Plane className="w-10 h-10 text-primary" />
        </div>
        <h3 className="font-display font-bold text-xl text-foreground mb-2">
          No trips booked yet
        </h3>
        <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
          Start your adventure by exploring our amazing destinations and booking your first trip!
        </p>
        <motion.a
          href="/#destinations"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full gradient-primary text-primary-foreground font-bold shadow-glow"
        >
          <MapPin className="w-4 h-4" />
          Explore Destinations
        </motion.a>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      {bookings.slice(0, 5).map((booking, index) => {
        const status = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.pending;
        const StatusIcon = status.icon;

        return (
          <motion.div
            key={booking.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ scale: 1.01, x: 4 }}
            onClick={() => onSelect(booking)}
            className="group bg-card border border-border rounded-xl p-4 cursor-pointer hover:shadow-lg hover:border-primary/30 transition-all duration-300"
          >
            <div className="flex items-center gap-4">
              {booking.destination_image ? (
                <img
                  src={booking.destination_image}
                  alt={booking.destination_name}
                  className="w-16 h-16 object-cover rounded-xl shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center shrink-0">
                  <MapPin className="w-6 h-6 text-muted-foreground" />
                </div>
              )}
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-display font-semibold text-foreground truncate">
                    {booking.destination_name}
                  </h4>
                  <div className={cn("flex items-center gap-1 px-2 py-1 rounded-full shrink-0", status.bg)}>
                    <StatusIcon className={cn("w-3 h-3", status.color)} />
                    <span className={cn("text-xs font-medium capitalize", status.color)}>
                      {booking.status}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {format(new Date(booking.travel_date), "MMM d")}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {booking.adults + booking.children}
                  </span>
                  <span className="flex items-center gap-1 font-medium text-foreground">
                    <DollarSign className="w-3.5 h-3.5" />
                    {Number(booking.total_price).toLocaleString()}
                  </span>
                </div>
              </div>
              
              <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};
