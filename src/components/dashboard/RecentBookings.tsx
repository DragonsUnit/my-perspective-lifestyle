import { format } from "date-fns";
import { Calendar, Users, Clock, CheckCircle, XCircle, Plane, ChevronRight, MapPin } from "lucide-react";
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
      <div className="bg-card border border-border rounded-xl p-10 text-center">
        <Plane className="w-6 h-6 text-muted-foreground mx-auto mb-3" />
        <h3 className="text-sm font-medium text-foreground mb-1">No trips booked yet</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Explore destinations to book your first trip.
        </p>
        <a
          href="/#destinations"
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          <MapPin className="w-4 h-4" />
          Explore destinations
        </a>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border rounded-xl border border-border bg-card">
      {bookings.slice(0, 5).map((booking) => {
        const status = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.pending;
        const StatusIcon = status.icon;

        return (
          <button
            key={booking.id}
            onClick={() => onSelect(booking)}
            className="group flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40"
          >
            {booking.destination_image ? (
              <img
                src={booking.destination_image}
                alt={booking.destination_name}
                className="w-10 h-10 object-cover rounded-lg shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-muted-foreground" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-medium text-foreground truncate">
                  {booking.destination_name}
                </h4>
                <span className={cn("inline-flex items-center gap-1 text-xs capitalize", status.color)}>
                  <StatusIcon className="w-3 h-3" />
                  {booking.status}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {format(new Date(booking.travel_date), "MMM d")}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {booking.adults + booking.children}
                </span>
              </div>
            </div>

            <span className="text-sm font-medium tabular-nums text-foreground shrink-0">
              ${Number(booking.total_price).toLocaleString()}
            </span>
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
          </button>
        );
      })}
    </div>
  );
};
