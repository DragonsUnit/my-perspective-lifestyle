import { motion } from "framer-motion";
import { format, differenceInDays } from "date-fns";
import { Calendar, MapPin, Users, Clock, ArrowRight } from "lucide-react";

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

interface UpcomingTripProps {
  booking: Booking | null;
  onClick: () => void;
}

export const UpcomingTrip = ({ booking, onClick }: UpcomingTripProps) => {
  if (!booking) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-accent/10 to-secondary/20 border border-border p-6"
      >
        <div className="relative z-10">
          <h3 className="font-display font-bold text-xl text-foreground mb-2">
            No upcoming trips
          </h3>
          <p className="text-muted-foreground mb-4">
            Start planning your next adventure!
          </p>
          <motion.a
            href="/#destinations"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full gradient-primary text-primary-foreground text-sm font-medium"
          >
            Explore Now <ArrowRight className="w-4 h-4" />
          </motion.a>
        </div>
        <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 rounded-full blur-3xl" />
      </motion.div>
    );
  }

  const daysUntilTrip = differenceInDays(new Date(booking.travel_date), new Date());
  const tripDuration = differenceInDays(new Date(booking.return_date), new Date(booking.travel_date));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      onClick={onClick}
      className="relative overflow-hidden rounded-2xl cursor-pointer group"
    >
      {/* Background Image */}
      {booking.destination_image && (
        <div className="absolute inset-0">
          <img
            src={booking.destination_image}
            alt={booking.destination_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/60 to-background/20" />
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 p-6">
        {/* Countdown Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/90 text-primary-foreground text-sm font-medium mb-4">
          <Clock className="w-4 h-4" />
          {daysUntilTrip > 0 ? `${daysUntilTrip} days to go!` : "Trip starts today!"}
        </div>

        <h3 className="font-display font-bold text-2xl text-foreground mb-2">
          {booking.destination_name}
        </h3>

        <div className="flex flex-wrap items-center gap-4 text-sm text-foreground/80 mb-4">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            {format(new Date(booking.travel_date), "MMM d")} - {format(new Date(booking.return_date), "MMM d, yyyy")}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4" />
            {tripDuration} nights
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            {booking.adults + booking.children} travelers
          </span>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Total: <span className="font-bold text-foreground">${Number(booking.total_price).toLocaleString()}</span>
          </p>
          <motion.span
            whileHover={{ x: 4 }}
            className="flex items-center gap-1 text-primary text-sm font-medium"
          >
            View Details <ArrowRight className="w-4 h-4" />
          </motion.span>
        </div>
      </div>
    </motion.div>
  );
};
