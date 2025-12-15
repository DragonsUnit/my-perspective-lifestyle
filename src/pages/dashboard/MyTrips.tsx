import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useOutletContext } from "react-router-dom";
import { format } from "date-fns";
import { 
  Plane, Calendar, Users, DollarSign, MapPin, Filter,
  Clock, CheckCircle, XCircle, Search, X, ChevronDown
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { User } from "@supabase/supabase-js";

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

const statusConfig = {
  pending: { icon: Clock, color: "text-yellow-500", bg: "bg-yellow-500/10", label: "Pending" },
  confirmed: { icon: CheckCircle, color: "text-green-500", bg: "bg-green-500/10", label: "Confirmed" },
  cancelled: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10", label: "Cancelled" },
  completed: { icon: Plane, color: "text-primary", bg: "bg-primary/10", label: "Completed" },
};

const MyTrips = () => {
  const { user } = useOutletContext<{ user: User | null }>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchBookings(user.id);
    }
  }, [user?.id]);

  const fetchBookings = async (userId: string) => {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("user_id", userId)
      .order("travel_date", { ascending: false });

    if (!error && data) {
      setBookings(data);
    }
    setLoading(false);
  };

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch = booking.destination_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !statusFilter || booking.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
        <h1 className="font-display font-bold text-2xl text-foreground mb-1">My Trips</h1>
        <p className="text-muted-foreground">View and manage all your travel bookings</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search destinations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setStatusFilter(null)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              !statusFilter ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            All
          </button>
          {Object.entries(statusConfig).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                statusFilter === key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {config.label}
            </button>
          ))}
        </div>
      </div>

      {/* Trips Grid */}
      {filteredBookings.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <Plane className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-display font-semibold text-lg text-foreground mb-2">No trips found</h3>
          <p className="text-muted-foreground">
            {searchQuery || statusFilter ? "Try adjusting your filters" : "Book your first adventure!"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredBookings.map((booking, index) => {
            const status = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.pending;
            const StatusIcon = status.icon;

            return (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ scale: 1.02 }}
                onClick={() => setSelectedBooking(booking)}
                className="bg-card border border-border rounded-2xl overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
              >
                {booking.destination_image && (
                  <div className="h-40 overflow-hidden">
                    <img
                      src={booking.destination_image}
                      alt={booking.destination_name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <h3 className="font-display font-semibold text-lg text-foreground">
                      {booking.destination_name}
                    </h3>
                    <div className={cn("flex items-center gap-1 px-2 py-1 rounded-full shrink-0", status.bg)}>
                      <StatusIcon className={cn("w-3 h-3", status.color)} />
                      <span className={cn("text-xs font-medium", status.color)}>{status.label}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(booking.travel_date), "MMM d, yyyy")}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {booking.adults + booking.children} travelers
                    </span>
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <DollarSign className="w-4 h-4" />
                      {Number(booking.total_price).toLocaleString()}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBooking(null)}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-card border border-border rounded-2xl z-50 overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between p-5 border-b border-border">
                <h2 className="font-display font-bold text-xl text-foreground">Trip Details</h2>
                <button onClick={() => setSelectedBooking(null)} className="p-2 rounded-lg hover:bg-muted">
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <div className="p-5 max-h-[70vh] overflow-y-auto space-y-4">
                {selectedBooking.destination_image && (
                  <img src={selectedBooking.destination_image} alt="" className="w-full h-48 object-cover rounded-xl" />
                )}
                <div>
                  <p className="text-sm text-muted-foreground">Destination</p>
                  <p className="font-semibold text-foreground flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    {selectedBooking.destination_name}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 rounded-xl p-3">
                    <p className="text-xs text-muted-foreground">Travel Date</p>
                    <p className="font-medium">{format(new Date(selectedBooking.travel_date), "MMM d, yyyy")}</p>
                  </div>
                  <div className="bg-muted/50 rounded-xl p-3">
                    <p className="text-xs text-muted-foreground">Return Date</p>
                    <p className="font-medium">{format(new Date(selectedBooking.return_date), "MMM d, yyyy")}</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-border flex justify-between items-center">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-display font-bold text-2xl text-primary">
                    ${Number(selectedBooking.total_price).toLocaleString()}
                  </span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MyTrips;
