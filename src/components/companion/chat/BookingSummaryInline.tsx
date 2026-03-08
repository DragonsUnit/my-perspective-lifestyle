import { motion } from "framer-motion";
import { Calendar, MapPin, Users, Clock, CheckCircle, XCircle, Plane } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

const statusConfig: Record<string, { icon: any; color: string; label: string }> = {
  pending: { icon: Clock, color: "text-yellow-500", label: "Pending" },
  confirmed: { icon: CheckCircle, color: "text-green-500", label: "Confirmed" },
  cancelled: { icon: XCircle, color: "text-red-500", label: "Cancelled" },
  completed: { icon: Plane, color: "text-primary", label: "Completed" },
};

export const BookingSummaryInline = ({ booking }: { booking: any }) => {
  const status = statusConfig[booking.status] || statusConfig.pending;
  const StatusIcon = status.icon;
  const destination = booking.destination_name || booking.hotels?.name || "Trip";
  const travelDate = booking.travel_date || booking.check_in_date;
  const returnDate = booking.return_date || booking.check_out_date;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-xl border border-border/60 bg-background p-3 space-y-2"
    >
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-xs text-foreground truncate">{destination}</h4>
        <div className={cn("flex items-center gap-1 text-[11px] font-medium", status.color)}>
          <StatusIcon className="w-3 h-3" />
          {status.label}
        </div>
      </div>
      <div className="flex items-center gap-3 text-muted-foreground text-[11px]">
        {travelDate && (
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            <span>{format(new Date(travelDate), "MMM d")}</span>
            {returnDate && <span>— {format(new Date(returnDate), "MMM d")}</span>}
          </div>
        )}
        {(booking.adults || booking.guests) && (
          <div className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            <span>{booking.adults || booking.guests} guests</span>
          </div>
        )}
      </div>
      {booking.total_price && (
        <div className="text-xs font-bold text-foreground">
          ${Number(booking.total_price).toLocaleString()}
        </div>
      )}
    </motion.div>
  );
};
