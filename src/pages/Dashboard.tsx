import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { 
  Plane, Calendar, DollarSign, X, Download, Printer,
  Clock, CheckCircle, XCircle, Users, MapPin, TrendingUp,
  Sparkles, Globe, Award, Pencil, Save, Minus, Plus, AlertTriangle, MessageSquare
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CompanionChatPanel } from "@/components/companion/CompanionChatPanel";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import logo from "@/assets/logo.png";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { RecentBookings } from "@/components/dashboard/RecentBookings";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { UpcomingTrip } from "@/components/dashboard/UpcomingTrip";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";
import { Suspense, lazy } from "react";
const AnimatedGlobe3D = lazy(() => import("@/components/3d/AnimatedGlobe3D"));
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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

const Dashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedBooking, setEditedBooking] = useState<Partial<Booking>>({});
  const [savingBooking, setSavingBooking] = useState(false);
  const [companionOpen, setCompanionOpen] = useState(false);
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

  const handleEditBooking = () => {
    if (selectedBooking) {
      setEditedBooking({
        travel_date: selectedBooking.travel_date,
        return_date: selectedBooking.return_date,
        adults: selectedBooking.adults,
        children: selectedBooking.children,
      });
      setIsEditing(true);
    }
  };

  const handleSaveBooking = async () => {
    if (!selectedBooking) return;
    
    setSavingBooking(true);
    try {
      const { error } = await supabase
        .from("bookings")
        .update({
          travel_date: editedBooking.travel_date,
          return_date: editedBooking.return_date,
          adults: editedBooking.adults,
          children: editedBooking.children,
        })
        .eq("id", selectedBooking.id);

      if (error) throw error;

      setBookings(prev =>
        prev.map(b =>
          b.id === selectedBooking.id
            ? { ...b, ...editedBooking }
            : b
        )
      );
      setSelectedBooking({ ...selectedBooking, ...editedBooking } as Booking);
      setIsEditing(false);
      
      toast({
        title: "Booking Updated",
        description: "Your booking details have been saved.",
      });
    } catch (error: any) {
      console.error("Error updating booking:", error);
      toast({
        title: "Error",
        description: "Failed to update booking. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingBooking(false);
    }
  };

  const handleDownloadReceipt = async (booking: Booking) => {
    const { default: html2canvas } = await import("html2canvas");
    const { default: jsPDF } = await import("jspdf");
    
    const receiptElement = document.getElementById("booking-receipt");
    if (!receiptElement) return;

    const canvas = await html2canvas(receiptElement, { scale: 2, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const imgWidth = 190;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
    pdf.save(`booking-${booking.destination_name.replace(/\s+/g, "-")}.pdf`);
    
    toast({ title: "Receipt Downloaded", description: "Your booking receipt has been saved." });
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const upcomingBooking = bookings.find(
    (b) => (b.status === "pending" || b.status === "confirmed") && new Date(b.travel_date) > new Date()
  );

  // Calculate spending data for chart
  const spendingData = bookings
    .filter(b => b.status !== "cancelled")
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-6)
    .map(b => ({
      name: format(new Date(b.created_at), "MMM"),
      amount: Number(b.total_price),
    }));

  // Travel insights
  const totalSpent = bookings.filter(b => b.status !== "cancelled").reduce((acc, b) => acc + Number(b.total_price), 0);
  const avgTripCost = bookings.length > 0 ? Math.round(totalSpent / bookings.filter(b => b.status !== "cancelled").length) : 0;
  const uniqueDestinations = new Set(bookings.map(b => b.destination_name)).size;

  const stats = [
    { label: "Total Trips", value: bookings.length, icon: Plane, variant: "primary" as const },
    { label: "Upcoming", value: bookings.filter(b => b.status === "pending" || b.status === "confirmed").length, icon: Calendar, variant: "default" as const },
    { label: "Completed", value: bookings.filter(b => b.status === "completed").length, icon: CheckCircle, variant: "default" as const },
    { label: "Total Spent", value: `$${totalSpent.toLocaleString()}`, icon: DollarSign, variant: "secondary" as const },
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
      <DashboardSidebar onSignOut={handleSignOut} userEmail={user?.email} />

      <main className="flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-bold text-2xl text-foreground">Welcome back! 👋</h1>
              <p className="text-sm text-muted-foreground">Here's what's happening with your travels</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCompanionOpen(!companionOpen)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${companionOpen ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-border hover:border-primary/50'}`}
              >
                <img src={logo} alt="Aero" className="w-4 h-4 rounded-full" />
                <span className="hidden sm:inline">Ask Aero</span>
              </button>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Quick Actions */}
          <section>
            <h2 className="font-display font-semibold text-lg text-foreground mb-4">Quick Actions</h2>
            <QuickActions />
          </section>

          {/* Stats Grid */}
          <section>
            <h2 className="font-display font-semibold text-lg text-foreground mb-4">Your Stats</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((stat, index) => (
                <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                  <StatsCard {...stat} />
                </motion.div>
              ))}
            </div>
          </section>

          {/* Advanced Analytics Section */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Spending Chart */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-2 bg-card border border-border rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-display font-bold text-lg text-foreground">Spending Overview</h3>
                  <p className="text-sm text-muted-foreground">Your travel expenses over time</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-primary">+12%</span>
                </div>
              </div>
              {spendingData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={spendingData}>
                    <defs>
                      <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip 
                      contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }}
                      labelStyle={{ color: 'hsl(var(--foreground))' }}
                      formatter={(value: number) => [`$${value.toLocaleString()}`, 'Amount']}
                    />
                    <Area type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorAmount)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                  <p>No spending data yet</p>
                </div>
              )}
            </motion.div>

            {/* Travel Insights */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-accent/5 to-secondary/10 border border-border rounded-2xl p-6"
            >
              {/* Mini 3D Globe Background */}
              <div className="absolute inset-0 opacity-30 pointer-events-none">
                <Suspense fallback={null}>
                  <AnimatedGlobe3D />
                </Suspense>
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-6">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <h3 className="font-display font-bold text-lg text-foreground">Travel Insights</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-3 bg-background/60 backdrop-blur-sm rounded-xl">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Globe className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">{uniqueDestinations}</p>
                      <p className="text-xs text-muted-foreground">Destinations Explored</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-3 bg-background/60 backdrop-blur-sm rounded-xl">
                    <div className="p-2 bg-accent/20 rounded-lg">
                      <DollarSign className="w-5 h-5 text-accent-foreground" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">${avgTripCost.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Avg. Trip Cost</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-3 bg-background/60 backdrop-blur-sm rounded-xl">
                    <div className="p-2 bg-secondary/20 rounded-lg">
                      <Award className="w-5 h-5 text-secondary-foreground" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">Explorer</p>
                      <p className="text-xs text-muted-foreground">Traveler Level</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* Upcoming Trip & Recent Bookings */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-1">
              <h2 className="font-display font-semibold text-lg text-foreground mb-4">Next Adventure</h2>
              <UpcomingTrip booking={upcomingBooking || null} onClick={() => upcomingBooking && setSelectedBooking(upcomingBooking)} />
            </section>

            <section className="lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-semibold text-lg text-foreground">Recent Bookings</h2>
                {bookings.length > 5 && (
                  <button className="text-sm text-primary font-medium hover:underline">View All</button>
                )}
              </div>
              <RecentBookings bookings={bookings} onSelect={setSelectedBooking} />
            </section>
          </div>
        </div>
      </main>

      {/* Enhanced Booking Detail Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setSelectedBooking(null); setIsEditing(false); }}
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg bg-card border border-border rounded-3xl shadow-2xl overflow-hidden"
              id="booking-receipt"
            >
              {/* Header Image */}
              <div className="relative h-48">
                {selectedBooking.destination_image ? (
                  <img
                    src={selectedBooking.destination_image}
                    alt={selectedBooking.destination_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary via-primary/80 to-accent flex items-center justify-center">
                    <Plane className="w-16 h-16 text-primary-foreground/50" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
                
                {/* Close Button */}
                <button
                  onClick={() => { setSelectedBooking(null); setIsEditing(false); }}
                  className="absolute top-4 right-4 p-2.5 bg-black/50 hover:bg-black/70 rounded-full transition-colors backdrop-blur-sm"
                >
                  <X className="w-5 h-5 text-white" />
                </button>

                {/* Edit Button */}
                {(selectedBooking.status === "pending" || selectedBooking.status === "confirmed") && !isEditing && (
                  <button
                    onClick={handleEditBooking}
                    className="absolute top-4 left-4 p-2.5 bg-black/50 hover:bg-black/70 rounded-full transition-colors backdrop-blur-sm"
                  >
                    <Pencil className="w-5 h-5 text-white" />
                  </button>
                )}

                {/* Destination Title */}
                <div className="absolute bottom-4 left-6 right-6">
                  <h2 className="font-display font-bold text-2xl text-foreground drop-shadow-lg">
                    {selectedBooking.destination_name}
                  </h2>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 space-y-5">
                {/* Status Badge */}
                <div className="flex justify-center">
                  {(() => {
                    const status = statusConfig[selectedBooking.status as keyof typeof statusConfig] || statusConfig.pending;
                    const StatusIcon = status.icon;
                    return (
                      <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${status.bg} ${status.color}`}>
                        <StatusIcon className="w-4 h-4" />
                        {status.label}
                      </span>
                    );
                  })()}
                </div>

                {/* Trip Details Grid */}
                {isEditing ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <Popover>
                        <PopoverTrigger asChild>
                          <button className="bg-muted/50 rounded-2xl p-4 text-center border border-primary/50 hover:border-primary transition-colors">
                            <Calendar className="w-5 h-5 text-primary mx-auto mb-2" />
                            <p className="text-xs text-muted-foreground mb-1">Departure</p>
                            <p className="font-bold text-foreground">
                              {editedBooking.travel_date ? format(new Date(editedBooking.travel_date), "MMM d, yyyy") : "Select"}
                            </p>
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <CalendarComponent
                            mode="single"
                            selected={editedBooking.travel_date ? new Date(editedBooking.travel_date) : undefined}
                            onSelect={(date) => date && setEditedBooking(prev => ({ ...prev, travel_date: format(date, "yyyy-MM-dd") }))}
                            disabled={(date) => date < new Date()}
                          />
                        </PopoverContent>
                      </Popover>
                      <Popover>
                        <PopoverTrigger asChild>
                          <button className="bg-muted/50 rounded-2xl p-4 text-center border border-primary/50 hover:border-primary transition-colors">
                            <Calendar className="w-5 h-5 text-primary mx-auto mb-2" />
                            <p className="text-xs text-muted-foreground mb-1">Return</p>
                            <p className="font-bold text-foreground">
                              {editedBooking.return_date ? format(new Date(editedBooking.return_date), "MMM d, yyyy") : "Select"}
                            </p>
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                          <CalendarComponent
                            mode="single"
                            selected={editedBooking.return_date ? new Date(editedBooking.return_date) : undefined}
                            onSelect={(date) => date && setEditedBooking(prev => ({ ...prev, return_date: format(date, "yyyy-MM-dd") }))}
                            disabled={(date) => date < new Date(editedBooking.travel_date || new Date())}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* Editable Travelers */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-muted/50 rounded-2xl p-4 border border-border/50">
                        <Users className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-2 text-center">Adults</p>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => setEditedBooking(prev => ({ ...prev, adults: Math.max(1, (prev.adults || 1) - 1) }))}
                            className="p-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-bold text-lg w-8 text-center">{editedBooking.adults || 1}</span>
                          <button
                            onClick={() => setEditedBooking(prev => ({ ...prev, adults: (prev.adults || 1) + 1 }))}
                            className="p-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="bg-muted/50 rounded-2xl p-4 border border-border/50">
                        <Users className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-2 text-center">Children</p>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => setEditedBooking(prev => ({ ...prev, children: Math.max(0, (prev.children || 0) - 1) }))}
                            className="p-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-bold text-lg w-8 text-center">{editedBooking.children || 0}</span>
                          <button
                            onClick={() => setEditedBooking(prev => ({ ...prev, children: (prev.children || 0) + 1 }))}
                            className="p-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Save/Cancel Edit Buttons */}
                    <div className="flex gap-3">
                      <button
                        onClick={handleSaveBooking}
                        disabled={savingBooking}
                        className="flex-1 py-3 px-4 bg-primary text-primary-foreground font-medium rounded-xl transition-colors flex items-center justify-center gap-2 hover:bg-primary/90 disabled:opacity-50"
                      >
                        {savingBooking ? (
                          <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        Save Changes
                      </button>
                      <button
                        onClick={() => setIsEditing(false)}
                        className="flex-1 py-3 px-4 bg-muted hover:bg-muted/80 text-foreground font-medium rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-muted/50 rounded-2xl p-4 text-center border border-border/50">
                        <Calendar className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Departure</p>
                        <p className="font-bold text-foreground">{format(new Date(selectedBooking.travel_date), "MMM d, yyyy")}</p>
                      </div>
                      <div className="bg-muted/50 rounded-2xl p-4 text-center border border-border/50">
                        <Calendar className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Return</p>
                        <p className="font-bold text-foreground">{format(new Date(selectedBooking.return_date), "MMM d, yyyy")}</p>
                      </div>
                    </div>

                    {/* Duration & Travelers */}
                    <div className="flex gap-4">
                      <div className="flex-1 bg-muted/50 rounded-2xl p-4 text-center border border-border/50">
                        <Clock className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Duration</p>
                        <p className="font-bold text-foreground">
                          {differenceInDays(new Date(selectedBooking.return_date), new Date(selectedBooking.travel_date))} nights
                        </p>
                      </div>
                      <div className="flex-1 bg-muted/50 rounded-2xl p-4 text-center border border-border/50">
                        <Users className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Travelers</p>
                        <p className="font-bold text-foreground">
                          {selectedBooking.adults + selectedBooking.children} guests
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* Extras */}
                {selectedBooking.extras && selectedBooking.extras.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2 text-center">Included Extras</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {selectedBooking.extras.map((extra) => (
                        <span key={extra} className="px-3 py-1.5 bg-primary/10 text-primary text-xs rounded-full font-medium">
                          {extra}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Total Price */}
                <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-accent/10 rounded-2xl p-5 text-center border border-primary/20">
                  <p className="text-sm text-muted-foreground mb-1">Total Price</p>
                  <p className="font-display font-bold text-4xl text-primary">
                    ${Number(selectedBooking.total_price).toLocaleString()}
                  </p>
                </div>

                {/* Action Buttons - Only show when not editing */}
                {!isEditing && (
                  <>
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleDownloadReceipt(selectedBooking)}
                        className="flex-1 py-3 px-4 bg-primary/10 hover:bg-primary/20 text-primary font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </button>
                      <button
                        onClick={handlePrintReceipt}
                        className="flex-1 py-3 px-4 bg-muted hover:bg-muted/80 text-foreground font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                      >
                        <Printer className="w-4 h-4" />
                        Print
                      </button>
                    </div>

                    {/* Message Provider Button */}
                    <button
                      onClick={() => {
                        const conversationId = `conv_${selectedBooking.id}_${Date.now()}`;
                        navigate(`/dashboard/messages?conversation=${conversationId}&booking=${selectedBooking.id}&destination=${encodeURIComponent(selectedBooking.destination_name)}`);
                      }}
                      className="w-full py-3 px-4 bg-accent hover:bg-accent/80 text-accent-foreground font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Message Provider
                    </button>

                    {/* Cancel Button */}
                    {(selectedBooking.status === "pending" || selectedBooking.status === "confirmed") && (
                      <button
                        onClick={() => setShowCancelDialog(true)}
                        disabled={cancellingBooking}
                        className="w-full py-3 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive font-medium rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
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
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-2">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <AlertDialogTitle className="text-center">Cancel Booking?</AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              Are you sure you want to cancel your booking to{" "}
              <span className="font-semibold text-foreground">{selectedBooking?.destination_name}</span>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center gap-3">
            <AlertDialogCancel className="flex-1">Keep Booking</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (selectedBooking) {
                  handleCancelBooking(selectedBooking.id);
                }
                setShowCancelDialog(false);
              }}
              className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, Cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <CompanionChatPanel isOpen={companionOpen} onToggle={() => setCompanionOpen(false)} />

      {/* Mobile FAB */}
      {!companionOpen && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={() => setCompanionOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-xl shadow-primary/30"
        >
          <img src={logo} alt="Aero" className="w-8 h-8 rounded-full" />
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-secondary animate-pulse" />
        </motion.button>
      )}
    </div>
  );
};

export default Dashboard;
