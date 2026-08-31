import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useOutletContext, useNavigate } from "react-router-dom";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, differenceInDays } from "date-fns";
import { 
  Plane, Calendar, Users, DollarSign, MapPin,
  Clock, CheckCircle, XCircle, Search, X, ChevronLeft, ChevronRight,
  CalendarDays, LayoutGrid, Download, Printer, Pencil, Save, Minus, Plus, AlertTriangle, MessageSquare
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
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
import Seo from "@/components/Seo";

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
  pending: { icon: Clock, color: "text-yellow-500", bg: "bg-yellow-500/10", border: "border-yellow-500/30", label: "Pending" },
  confirmed: { icon: CheckCircle, color: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/30", label: "Confirmed" },
  cancelled: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/30", label: "Cancelled" },
  completed: { icon: Plane, color: "text-primary", bg: "bg-primary/10", border: "border-primary/30", label: "Completed" },
};

const MyTrips = () => {
  const { user } = useOutletContext<{ user: User | null }>();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "calendar">("grid");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [cancellingBooking, setCancellingBooking] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedBooking, setEditedBooking] = useState<Partial<Booking>>({});
  const [savingBooking, setSavingBooking] = useState(false);
  const { toast } = useToast();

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

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingBooking(true);
    try {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId);

      if (error) throw error;

      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: "cancelled" } : b));
      setSelectedBooking(null);
      toast({ title: "Booking Cancelled", description: "Your booking has been cancelled." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to cancel booking.", variant: "destructive" });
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
    
    const element = document.getElementById("trip-detail-modal");
    if (!element) return;

    const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const imgWidth = 190;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
    pdf.save(`trip-${booking.destination_name.replace(/\s+/g, "-")}.pdf`);
    
    toast({ title: "Downloaded!", description: "Receipt saved successfully." });
  };

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch = booking.destination_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !statusFilter || booking.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calendar helpers
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDay = monthStart.getDay();

  const getBookingsForDay = (day: Date) => {
    return bookings.filter(b => {
      const travelDate = new Date(b.travel_date);
      const returnDate = new Date(b.return_date);
      return day >= travelDate && day <= returnDate;
    });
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
      <Seo
        title="My Trips"
        description="View, manage and edit all your Aero travel bookings in one place."
        path="/dashboard/trips"
        noindex
      />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground mb-1">My Trips</h1>
          <p className="text-muted-foreground">View and manage all your travel bookings</p>
        </div>
        
        {/* View Toggle */}
        <div className="flex items-center gap-2 bg-muted rounded-xl p-1">
          <button
            onClick={() => setViewMode("grid")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
              viewMode === "grid" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="w-4 h-4" />
            Grid
          </button>
          <button
            onClick={() => setViewMode("calendar")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
              viewMode === "calendar" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CalendarDays className="w-4 h-4" />
            Calendar
          </button>
        </div>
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

      {/* Calendar View */}
      {viewMode === "calendar" && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl overflow-hidden"
        >
          {/* Calendar Header */}
          <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="font-display font-bold text-lg">{format(currentMonth, "MMMM yyyy")}</h2>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 border-b border-border">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
              <div key={day} className="p-3 text-center text-sm font-medium text-muted-foreground bg-muted/20">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7">
            {/* Empty cells for days before month start */}
            {Array.from({ length: startDay }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[100px] p-2 border-b border-r border-border bg-muted/10" />
            ))}
            
            {daysInMonth.map((day, index) => {
              const dayBookings = getBookingsForDay(day);
              const isToday = isSameDay(day, new Date());
              
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "min-h-[100px] p-2 border-b border-r border-border transition-colors",
                    isToday && "bg-primary/5"
                  )}
                >
                  <span className={cn(
                    "inline-flex items-center justify-center w-7 h-7 rounded-full text-sm mb-1",
                    isToday && "bg-primary text-primary-foreground font-bold"
                  )}>
                    {format(day, "d")}
                  </span>
                  <div className="space-y-1">
                    {dayBookings.slice(0, 2).map(booking => {
                      const status = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.pending;
                      return (
                        <button
                          key={booking.id}
                          onClick={() => setSelectedBooking(booking)}
                          className={cn(
                            "w-full text-left text-xs px-2 py-1 rounded truncate font-medium transition-all hover:scale-[1.02]",
                            status.bg, status.color
                          )}
                        >
                          {booking.destination_name}
                        </button>
                      );
                    })}
                    {dayBookings.length > 2 && (
                      <span className="text-xs text-muted-foreground">+{dayBookings.length - 2} more</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Grid View */}
      {viewMode === "grid" && (
        <>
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
        </>
      )}

      {/* Enhanced Trip Details Modal */}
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
              id="trip-detail-modal"
              className="relative w-full max-w-lg bg-card border border-border rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              {/* Header with Image */}
              <div className="relative h-52">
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
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/50 to-transparent" />
                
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

                <div className="absolute bottom-4 left-6 right-6">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span className="text-sm text-muted-foreground">Destination</span>
                  </div>
                  <h2 className="font-display font-bold text-2xl text-foreground">
                    {selectedBooking.destination_name}
                  </h2>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {/* Status Badge */}
                {(() => {
                  const status = statusConfig[selectedBooking.status as keyof typeof statusConfig] || statusConfig.pending;
                  const StatusIcon = status.icon;
                  return (
                    <div className="flex justify-center">
                      <span className={cn(
                        "inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold border",
                        status.bg, status.color, status.border
                      )}>
                        <StatusIcon className="w-4 h-4" />
                        {status.label}
                      </span>
                    </div>
                  );
                })()}

                {/* Trip Details Grid */}
                {isEditing ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <Popover>
                        <PopoverTrigger asChild>
                          <button className="bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 text-center border border-primary/50 hover:border-primary transition-colors">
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
                          <button className="bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 text-center border border-primary/50 hover:border-primary transition-colors">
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
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 border border-border/50">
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
                      <div className="bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 border border-border/50">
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
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 text-center border border-border/50">
                        <Calendar className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Departure</p>
                        <p className="font-bold text-foreground">{format(new Date(selectedBooking.travel_date), "MMM d, yyyy")}</p>
                      </div>
                      <div className="bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 text-center border border-border/50">
                        <Calendar className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Return</p>
                        <p className="font-bold text-foreground">{format(new Date(selectedBooking.return_date), "MMM d, yyyy")}</p>
                      </div>
                    </div>

                    {/* Duration & Travelers */}
                    <div className="flex gap-3">
                      <div className="flex-1 bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 text-center border border-border/50">
                        <Clock className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Duration</p>
                        <p className="font-bold text-foreground">
                          {differenceInDays(new Date(selectedBooking.return_date), new Date(selectedBooking.travel_date))} nights
                        </p>
                      </div>
                      <div className="flex-1 bg-gradient-to-br from-muted/80 to-muted/40 rounded-2xl p-4 text-center border border-border/50">
                        <Users className="w-5 h-5 text-primary mx-auto mb-2" />
                        <p className="text-xs text-muted-foreground mb-1">Travelers</p>
                        <p className="font-bold text-foreground">
                          {selectedBooking.adults} Adults{selectedBooking.children > 0 && `, ${selectedBooking.children} Kids`}
                        </p>
                      </div>
                    </div>

                    {/* Extras */}
                    {selectedBooking.extras && selectedBooking.extras.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-2 text-center">Included Extras</p>
                        <div className="flex flex-wrap justify-center gap-2">
                          {selectedBooking.extras.map((extra) => (
                            <span key={extra} className="px-3 py-1.5 bg-primary/10 text-primary text-xs rounded-full font-medium border border-primary/20">
                              {extra}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Total Price */}
                    <div className="bg-gradient-to-r from-primary/15 via-primary/10 to-accent/15 rounded-2xl p-6 text-center border border-primary/20">
                      <p className="text-sm text-muted-foreground mb-1">Total Price</p>
                      <p className="font-display font-bold text-4xl text-primary">
                        ${Number(selectedBooking.total_price).toLocaleString()}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleDownloadReceipt(selectedBooking)}
                        className="flex-1 py-3 px-4 bg-primary text-primary-foreground font-medium rounded-xl transition-colors flex items-center justify-center gap-2 hover:bg-primary/90"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </button>
                      <button
                        onClick={() => window.print()}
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
                        className="w-full py-3 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive font-medium rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 border border-destructive/20"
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
    </div>
  );
};

export default MyTrips;
