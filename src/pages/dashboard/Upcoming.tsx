import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useOutletContext, Link, useNavigate } from "react-router-dom";
import { format, differenceInDays } from "date-fns";
import { 
  Calendar, MapPin, Users, Clock, Plane, ArrowRight, 
  X, Download, XCircle, Sparkles, Sun, Moon, AlertTriangle, MessageSquare
} from "lucide-react";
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
  extras?: string[];
}

const Upcoming = () => {
  const { user } = useOutletContext<{ user: User | null }>();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [cancellingBooking, setCancellingBooking] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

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

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingBooking(true);
    try {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId);

      if (error) throw error;

      setBookings(prev => prev.filter(b => b.id !== bookingId));
      setSelectedBooking(null);
      
      toast({
        title: "Booking Cancelled",
        description: "Your booking has been successfully cancelled.",
      });
    } catch (err) {
      console.error("Error cancelling booking:", err);
      toast({
        title: "Error",
        description: "Failed to cancel booking. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCancellingBooking(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!receiptRef.current || !selectedBooking) return;
    
    setGeneratingPdf(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const jsPDF = (await import("jspdf")).default;
      
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
      pdf.save(`booking-${selectedBooking.destination_name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
      
      toast({
        title: "Receipt Downloaded",
        description: "Your booking receipt has been saved as PDF.",
      });
    } catch (err) {
      console.error("Error generating PDF:", err);
      toast({
        title: "Error",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingPdf(false);
    }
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
          className="bg-gradient-to-br from-card via-card to-primary/5 border border-border rounded-3xl p-12 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/10 rounded-full blur-3xl" />
          
          <div className="relative">
            <div className="w-24 h-24 rounded-full gradient-primary flex items-center justify-center mx-auto mb-6 shadow-glow">
              <Plane className="w-12 h-12 text-primary-foreground" />
            </div>
            <h3 className="font-display font-bold text-2xl text-foreground mb-3">No upcoming trips</h3>
            <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
              Your next adventure awaits! Explore amazing destinations and create unforgettable memories.
            </p>
            <Link to="/#destinations">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full gradient-primary text-primary-foreground font-bold shadow-glow"
              >
                <Sparkles className="w-5 h-5" />
                Explore Destinations
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </Link>
          </div>
        </motion.div>
      ) : (
        <div className="grid gap-6">
          {bookings.map((booking, index) => {
            const daysUntil = differenceInDays(new Date(booking.travel_date), new Date());
            const tripDuration = differenceInDays(new Date(booking.return_date), new Date(booking.travel_date));

            return (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => setSelectedBooking(booking)}
                className="relative bg-gradient-to-br from-card to-card/80 border border-border rounded-3xl overflow-hidden group cursor-pointer hover-lift shadow-soft"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="flex flex-col lg:flex-row">
                  <div className="lg:w-80 h-56 lg:h-auto relative overflow-hidden">
                    {booking.destination_image ? (
                      <img
                        src={booking.destination_image}
                        alt={booking.destination_name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full gradient-primary flex items-center justify-center">
                        <MapPin className="w-16 h-16 text-primary-foreground/50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent lg:bg-gradient-to-r" />
                    
                    <div className="absolute top-4 left-4">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: index * 0.1 + 0.2, type: "spring" }}
                        className="px-4 py-2 rounded-2xl bg-white/95 dark:bg-black/80 backdrop-blur-sm shadow-lg"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center">
                            <Clock className="w-4 h-4 text-primary-foreground" />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Departing in</p>
                            <p className="font-bold text-foreground">
                              {daysUntil === 0 ? "Today!" : daysUntil === 1 ? "Tomorrow!" : `${daysUntil} days`}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </div>

                  <div className="flex-1 p-6 lg:p-8">
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h3 className="font-display font-bold text-2xl text-foreground mb-2">
                          {booking.destination_name}
                        </h3>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span>{tripDuration} nights adventure</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total</p>
                        <p className="font-display font-bold text-2xl text-primary">
                          ${Number(booking.total_price).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-muted/50 rounded-2xl p-4 text-center">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                          <Sun className="w-5 h-5 text-primary" />
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">Departure</p>
                        <p className="font-semibold text-foreground text-sm">
                          {format(new Date(booking.travel_date), "MMM d")}
                        </p>
                      </div>
                      
                      <div className="bg-muted/50 rounded-2xl p-4 text-center">
                        <div className="w-10 h-10 rounded-xl bg-secondary/20 flex items-center justify-center mx-auto mb-2">
                          <Moon className="w-5 h-5 text-secondary" />
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">Return</p>
                        <p className="font-semibold text-foreground text-sm">
                          {format(new Date(booking.return_date), "MMM d")}
                        </p>
                      </div>
                      
                      <div className="bg-muted/50 rounded-2xl p-4 text-center">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-2">
                          <Calendar className="w-5 h-5 text-accent" />
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">Duration</p>
                        <p className="font-semibold text-foreground text-sm">
                          {tripDuration} nights
                        </p>
                      </div>
                      
                      <div className="bg-muted/50 rounded-2xl p-4 text-center">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                          <Users className="w-5 h-5 text-primary" />
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">Travelers</p>
                        <p className="font-semibold text-foreground text-sm">
                          {booking.adults + booking.children} guests
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-medium transition-colors"
                      >
                        View Details
                        <ArrowRight className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {selectedBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBooking(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg bg-card border border-border rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              <div ref={receiptRef} className="bg-white text-gray-900">
                <div className="relative">
                  {selectedBooking.destination_image ? (
                    <img
                      src={selectedBooking.destination_image}
                      alt={selectedBooking.destination_name}
                      className="w-full h-44 object-cover"
                    />
                  ) : (
                    <div className="w-full h-44 bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                      <Plane className="w-16 h-16 text-white/50" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />
                </div>

                <div className="p-6 space-y-5">
                  <div className="text-center border-b border-gray-200 pb-4">
                    <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Booking Confirmation</p>
                    <h2 className="font-bold text-2xl text-gray-900">
                      {selectedBooking.destination_name}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Booking ID: {selectedBooking.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-xl p-4 text-center">
                      <p className="text-xs text-gray-500 mb-1">Departure</p>
                      <p className="font-bold text-gray-900">
                        {format(new Date(selectedBooking.travel_date), "MMM d, yyyy")}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 text-center">
                      <p className="text-xs text-gray-500 mb-1">Return</p>
                      <p className="font-bold text-gray-900">
                        {format(new Date(selectedBooking.return_date), "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-center gap-3">
                    <Users className="w-5 h-5 text-emerald-600" />
                    <span className="font-medium text-gray-900">
                      {selectedBooking.adults} Adults
                      {selectedBooking.children > 0 && `, ${selectedBooking.children} Children`}
                    </span>
                  </div>
                  
                  {selectedBooking.extras && selectedBooking.extras.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2">
                      {selectedBooking.extras.map((extra) => (
                        <span key={extra} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 text-xs rounded-full font-medium">
                          {extra}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <div className="border-t border-dashed border-gray-300 pt-4 text-center">
                    <p className="text-sm text-gray-500 mb-1">Total Amount</p>
                    <p className="font-bold text-3xl text-emerald-600">
                      ${Number(selectedBooking.total_price).toLocaleString()}
                    </p>
                  </div>

                  <div className="text-center text-xs text-gray-400 pt-2">
                    <p>Thank you for booking with us!</p>
                    <p>Generated on {format(new Date(), "MMM d, yyyy 'at' h:mm a")}</p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedBooking(null)}
                className="absolute top-4 right-4 p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors z-10"
              >
                <X className="w-4 h-4 text-white" />
              </button>

              <div className="p-4 border-t border-border bg-card space-y-3">
                <button
                  onClick={handleDownloadPdf}
                  disabled={generatingPdf}
                  className="w-full py-3 px-4 gradient-primary text-primary-foreground font-medium rounded-xl flex items-center justify-center gap-2 shadow-glow disabled:opacity-50"
                >
                  {generatingPdf ? (
                    <>
                      <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Download Receipt
                    </>
                  )}
                </button>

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
                
                <button
                  onClick={() => setShowCancelDialog(true)}
                  disabled={cancellingBooking}
                  className="w-full py-3 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive font-medium rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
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

export default Upcoming;