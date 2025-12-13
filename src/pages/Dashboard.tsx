import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { 
  Compass, LogOut, Calendar, Users, MapPin, DollarSign, 
  Clock, CheckCircle, XCircle, AlertCircle, Plane, ChevronRight
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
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
  pending: { icon: Clock, color: "text-yellow-500", bg: "bg-yellow-500/10" },
  confirmed: { icon: CheckCircle, color: "text-green-500", bg: "bg-green-500/10" },
  cancelled: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10" },
  completed: { icon: Plane, color: "text-primary", bg: "bg-primary/10" },
};

const Dashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      } else {
        fetchBookings(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchBookings = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (error: any) {
      console.error("Error fetching bookings:", error);
      toast({
        title: "Error",
        description: "Failed to load your bookings.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const stats = [
    { label: "Total Trips", value: bookings.length, icon: Plane },
    { label: "Upcoming", value: bookings.filter(b => b.status === "pending" || b.status === "confirmed").length, icon: Calendar },
    { label: "Completed", value: bookings.filter(b => b.status === "completed").length, icon: CheckCircle },
    { label: "Total Spent", value: `$${bookings.reduce((acc, b) => acc + Number(b.total_price), 0).toLocaleString()}`, icon: DollarSign },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-strong border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-glow">
              <Compass className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-foreground">Wanderlust</span>
          </Link>
          
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-foreground">{user?.email}</p>
                <p className="text-xs text-muted-foreground">Traveler</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSignOut}
                className="p-2.5 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-2">
            Welcome back! 👋
          </h1>
          <p className="text-muted-foreground">
            Here's an overview of your travel adventures.
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              whileHover={{ y: -5, scale: 1.02 }}
              className="bg-card border border-border rounded-2xl p-5 shadow-sm"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                  <stat.icon className="w-5 h-5 text-primary-foreground" />
                </div>
              </div>
              <p className="font-display font-bold text-2xl text-foreground">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Bookings Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display font-bold text-2xl text-foreground">Your Bookings</h2>
            <Link 
              to="/#destinations"
              className="text-sm text-primary font-medium hover:underline flex items-center gap-1"
            >
              Book New Trip <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {bookings.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-card border border-border rounded-2xl p-12 text-center"
            >
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Plane className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-display font-bold text-xl text-foreground mb-2">No trips yet</h3>
              <p className="text-muted-foreground mb-6">Start planning your next adventure!</p>
              <Link to="/#destinations">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-3 rounded-full gradient-primary text-primary-foreground font-bold shadow-glow"
                >
                  Explore Destinations
                </motion.button>
              </Link>
            </motion.div>
          ) : (
            <div className="grid gap-4">
              {bookings.map((booking, index) => {
                const status = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.pending;
                const StatusIcon = status.icon;
                
                return (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => setSelectedBooking(booking)}
                    className="bg-card border border-border rounded-2xl p-5 cursor-pointer hover:shadow-lg transition-all"
                  >
                    <div className="flex flex-col md:flex-row gap-4">
                      {booking.destination_image && (
                        <img
                          src={booking.destination_image}
                          alt={booking.destination_name}
                          className="w-full md:w-32 h-24 object-cover rounded-xl"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div>
                            <h3 className="font-display font-bold text-lg text-foreground">
                              {booking.destination_name}
                            </h3>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {format(new Date(booking.travel_date), "MMM d")} - {format(new Date(booking.return_date), "MMM d, yyyy")}
                            </p>
                          </div>
                          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${status.bg}`}>
                            <StatusIcon className={`w-4 h-4 ${status.color}`} />
                            <span className={`text-sm font-medium capitalize ${status.color}`}>
                              {booking.status}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {booking.adults} Adults{booking.children > 0 && `, ${booking.children} Children`}
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-4 h-4" />
                            ${Number(booking.total_price).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </main>

      {/* Booking Detail Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBooking(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-card border border-border rounded-3xl p-6 z-50 max-h-[80vh] overflow-y-auto"
            >
              <h2 className="font-display font-bold text-2xl text-foreground mb-4">
                Booking Details
              </h2>
              
              {selectedBooking.destination_image && (
                <img
                  src={selectedBooking.destination_image}
                  alt={selectedBooking.destination_name}
                  className="w-full h-48 object-cover rounded-xl mb-4"
                />
              )}
              
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Destination</p>
                  <p className="font-medium text-foreground">{selectedBooking.destination_name}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Travel Date</p>
                    <p className="font-medium text-foreground">
                      {format(new Date(selectedBooking.travel_date), "MMM d, yyyy")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Return Date</p>
                    <p className="font-medium text-foreground">
                      {format(new Date(selectedBooking.return_date), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Travelers</p>
                  <p className="font-medium text-foreground">
                    {selectedBooking.adults} Adults
                    {selectedBooking.children > 0 && `, ${selectedBooking.children} Children`}
                  </p>
                </div>
                {selectedBooking.extras && selectedBooking.extras.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground">Extras</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {selectedBooking.extras.map((extra) => (
                        <span key={extra} className="px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">
                          {extra}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="pt-4 border-t border-border">
                  <div className="flex items-center justify-between">
                    <p className="text-lg font-medium text-foreground">Total</p>
                    <p className="font-display font-bold text-2xl text-primary">
                      ${Number(selectedBooking.total_price).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedBooking(null)}
                className="w-full mt-6 py-3 rounded-xl bg-muted text-foreground font-medium"
              >
                Close
              </motion.button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
