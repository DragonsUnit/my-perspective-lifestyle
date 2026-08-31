import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Calendar, Users, MapPin, Mail, Phone, Download, ArrowRight, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Money } from "@/components/Money";
import { CancellationPolicy, CancellationPolicyT } from "@/components/CancellationPolicy";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import Seo from "@/components/Seo";

interface Booking {
  id: string;
  destination_name: string;
  destination_image: string | null;
  travel_date: string;
  return_date: string;
  adults: number;
  children: number;
  extras: string[] | null;
  total_price: number;
  currency: string;
  email: string;
  customer_name: string | null;
  customer_phone: string | null;
  cancellation_policy: CancellationPolicyT | null;
  status: string;
  created_at: string;
}

export default function BookingConfirmation() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) return;
    supabase
      .from("bookings")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) toast({ title: "Couldn't load booking", description: error.message, variant: "destructive" });
        setBooking(data as any);
        setLoading(false);
      });
  }, [bookingId]);

  if (loading) {
    return (
      <div className="min-h-screen container mx-auto px-4 py-16 max-w-3xl space-y-6">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">Booking not found</h1>
          <Button asChild><Link to="/">Back to home</Link></Button>
        </div>
      </div>
    );
  }

  const ref = booking.id.slice(0, 8).toUpperCase();
  const nights = Math.max(1, Math.ceil((new Date(booking.return_date).getTime() - new Date(booking.travel_date).getTime()) / 86400000));

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 via-background to-background">
      <Seo
        title={`Booking confirmed — ${booking.destination_name}`}
        description={`Your Aero trip to ${booking.destination_name} is confirmed for ${new Date(booking.travel_date).toLocaleDateString()}. Reference #${ref}.`}
        noindex
      />
      <div className="container mx-auto px-4 py-10 md:py-16 max-w-3xl">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-glow"
        >
          {booking.destination_image && (
            <div className="relative h-56 md:h-72 w-full">
              <img src={booking.destination_image} alt={booking.destination_name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <div className="flex items-center gap-2 text-sm opacity-90"><MapPin className="h-4 w-4" />{booking.destination_name}</div>
                <h1 className="text-2xl md:text-3xl font-bold mt-1">You're going to {booking.destination_name}!</h1>
              </div>
            </div>
          )}

          <div className="p-6 md:p-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring" }}
              className="flex items-center gap-3 mb-4"
            >
              <div className="h-12 w-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Confirmed</p>
                <p className="font-mono text-sm">Ref #{ref}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-muted-foreground">Total paid</p>
                <p className="text-2xl md:text-3xl font-bold text-primary">
                  <Money amount={booking.total_price} from={booking.currency || "USD"} />
                </p>
              </div>
            </motion.div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-border pt-6">
              <Detail icon={Calendar} label="Check-in" value={new Date(booking.travel_date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} />
              <Detail icon={Calendar} label="Check-out" value={new Date(booking.return_date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} />
              <Detail icon={Sparkles} label="Nights" value={`${nights}`} />
              <Detail icon={Users} label="Travelers" value={`${booking.adults} adult${booking.adults > 1 ? "s" : ""}${booking.children ? `, ${booking.children} child${booking.children > 1 ? "ren" : ""}` : ""}`} />
            </div>

            {booking.extras?.length ? (
              <div className="mt-6 border-t border-border pt-6">
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Add-ons</p>
                <div className="flex flex-wrap gap-2">
                  {booking.extras.map((e) => (
                    <span key={e} className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm">{e}</span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-6 border-t border-border pt-6 grid gap-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" /> Confirmation sent to <span className="text-foreground font-medium">{booking.email}</span></div>
              {booking.customer_phone && (
                <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" /> SMS updates to <span className="text-foreground font-medium">{booking.customer_phone}</span></div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Cancellation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-6"
        >
          <CancellationPolicy policy={booking.cancellation_policy} checkInDate={booking.travel_date} />
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-6 flex flex-col sm:flex-row gap-3"
        >
          <Button className="flex-1" onClick={() => window.print()}>
            <Download className="h-4 w-4 mr-2" /> Save receipt
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link to="/dashboard">Go to dashboard <ArrowRight className="h-4 w-4 ml-2" /></Link>
          </Button>
        </motion.div>
      </div>
    </div>
  );
}

function Detail({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-4 w-4 mt-0.5 text-primary shrink-0" />
      <div>
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold leading-tight">{value}</p>
      </div>
    </div>
  );
}
