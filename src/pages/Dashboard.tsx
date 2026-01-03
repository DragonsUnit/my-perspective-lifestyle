import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { 
  Plane, Calendar, DollarSign, TrendingUp, X,
  Clock, CheckCircle, XCircle, Users, MapPin
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { RecentBookings } from "@/components/dashboard/RecentBookings";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { UpcomingTrip } from "@/components/dashboard/UpcomingTrip";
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
  const [cancellingBooking, setCancellingBooking] = useState(false);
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

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingBooking(true);
    try {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId);

      if (error) throw error;

      setBookings(prev => 
        prev.map(b => b.id === bookingId ? { ...b, status: "cancelled" } : b)
      );
      setSelectedBooking(null);
      
      toast({
        title: "Booking Cancelled",
        description: "Your booking has been successfully cancelled.",
      });
    } catch (error: any) {
      console.error("Error cancelling booking:", error);
      toast({
        title: "Error",
        description: "Failed to cancel booking. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCancellingBooking(false);
    }
  };

  const upcomingBooking = bookings.find(
    (b) => (b.status === "pending" || b.status === "confirmed") && new Date(b.travel_date) > new Date()
  );

  const stats = [
    { 
      label: "Total Trips", 
      value: bookings.length, 
      icon: Plane,
      variant: "primary" as const,
    },
    { 
      label: "Upcoming", 
      value: bookings.filter(b => b.status === "pending" || b.status === "confirmed").length, 
      icon: Calendar,
      variant: "default" as const,
    },
    { 
      label: "Completed", 
      value: bookings.filter(b => b.status === "completed").length, 
      icon: CheckCircle,
      variant: "default" as const,
    },
    { 
      label: "Total Spent", 
      value: `$${bookings.reduce((acc, b) => acc + Number(b.total_price), 0).toLocaleString()}`, 
      icon: DollarSign,
      variant: "secondary" as const,
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex w-full">
      {/* Sidebar */}
      <DashboardSidebar onSignOut={handleSignOut} userEmail={user?.email} />

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-bold text-2xl text-foreground">
                Welcome back! 👋
              </h1>
              <p className="text-sm text-muted-foreground">
                Here's what's happening with your travels
              </p>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Quick Actions */}
          <section>
            <h2 className="font-display font-semibold text-lg text-foreground mb-4">
              Quick Actions
            </h2>
            <QuickActions />
          </section>

          {/* Stats Grid */}
          <section>
            <h2 className="font-display font-semibold text-lg text-foreground mb-4">
              Your Stats
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <StatsCard {...stat} />
                </motion.div>
              ))}
            </div>
          </section>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Upcoming Trip */}
            <section className="lg:col-span-1">
              <h2 className="font-display font-semibold text-lg text-foreground mb-4">
                Next Adventure
              </h2>
              <UpcomingTrip 
                booking={upcomingBooking || null} 
                onClick={() => upcomingBooking && setSelectedBooking(upcomingBooking)} 
              />
            </section>

            {/* Right Column - Recent Bookings */}
            <section className="lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-semibold text-lg text-foreground">
                  Recent Bookings
                </h2>
                {bookings.length > 5 && (
                  <button className="text-sm text-primary font-medium hover:underline">
                    View All
                  </button>
                )}
              </div>
              <RecentBookings bookings={bookings} onSelect={setSelectedBooking} />
            </section>
          </div>
        </div>
      </main>

      {/* Booking Detail Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBooking(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              {/* Modal Header with Image */}
              <div className="relative">
                {selectedBooking.destination_image ? (
                  <img
                    src={selectedBooking.destination_image}
                    alt={selectedBooking.destination_name}
                    className="w-full h-40 object-cover"
                  />
                ) : (
                  <div className="w-full h-40 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <MapPin className="w-12 h-12 text-primary/40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
                
                {/* Close Button */}
                <button
                  onClick={() => setSelectedBooking(null)}
                  className="absolute top-3 right-3 p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
                
                {/* Status Badge */}
                <div className="absolute bottom-3 left-4">
                  {(() => {
                    const status = statusConfig[selectedBooking.status as keyof typeof statusConfig] || statusConfig.pending;
                    const StatusIcon = status.icon;
                    return (
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${status.bg} ${status.color}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        {selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1)}
                      </span>
                    );
                  })()}
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-5 space-y-4">
                {/* Destination */}
                <div className="text-center pb-3 border-b border-border">
                  <h2 className="font-display font-bold text-xl text-foreground">
                    {selectedBooking.destination_name}
                  </h2>
                </div>
                
                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted/50 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Departure</p>
                    <p className="font-semibold text-foreground">
                      {format(new Date(selectedBooking.travel_date), "MMM d, yyyy")}
                    </p>
                  </div>
                  <div className="bg-muted/50 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Return</p>
                    <p className="font-semibold text-foreground">
                      {format(new Date(selectedBooking.return_date), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>
                
                {/* Travelers */}
                <div className="bg-muted/50 rounded-xl p-3 flex items-center justify-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="font-medium text-foreground">
                    {selectedBooking.adults} Adults
                    {selectedBooking.children > 0 && `, ${selectedBooking.children} Children`}
                  </span>
                </div>
                
                {/* Extras */}
                {selectedBooking.extras && selectedBooking.extras.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {selectedBooking.extras.map((extra) => (
                      <span key={extra} className="px-3 py-1 bg-primary/10 text-primary text-xs rounded-full font-medium">
                        {extra}
                      </span>
                    ))}
                  </div>
                )}
                
                {/* Total Price */}
                <div className="pt-3 border-t border-border text-center">
                  <p className="text-sm text-muted-foreground mb-1">Total Price</p>
                  <p className="font-display font-bold text-3xl text-primary">
                    ${Number(selectedBooking.total_price).toLocaleString()}
                  </p>
                </div>
                
                {/* Cancel Button */}
                {(selectedBooking.status === "pending" || selectedBooking.status === "confirmed") && (
                  <button
                    onClick={() => handleCancelBooking(selectedBooking.id)}
                    disabled={cancellingBooking}
                    className="w-full py-3 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive font-medium rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {cancellingBooking ? (
                      <>
                        <div className="w-4 h-4 border-2 border-destructive/30 border-t-destructive rounded-full animate-spin" />
                        Cancelling...
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        Cancel Booking
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
