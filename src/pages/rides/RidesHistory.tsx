import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, ArrowLeft, MapPin, Clock, Receipt, Plus } from "lucide-react";
import { format } from "date-fns";

interface Ride {
  id: string;
  booking_reference: string;
  status: string;
  ride_type: string;
  pickup_address: string;
  dropoff_address: string;
  estimated_fare: number | null;
  actual_fare: number | null;
  currency: string | null;
  created_at: string;
}

const statusColor: Record<string, string> = {
  completed: "bg-emerald-500/15 text-emerald-600",
  cancelled: "bg-destructive/15 text-destructive",
  searching: "bg-secondary/15 text-secondary",
  driver_assigned: "bg-primary/15 text-primary",
  in_progress: "bg-accent/15 text-accent-foreground",
};

export default function RidesHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const { data } = await supabase
        .from("ride_bookings")
        .select(
          "id, booking_reference, status, ride_type, pickup_address, dropoff_address, estimated_fare, actual_fare, currency, created_at",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      setRides((data || []) as Ride[]);
      setLoading(false);
    })();
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/rides")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <Car className="w-5 h-5 text-primary" />
          <h1 className="font-display text-lg font-bold">Ride history</h1>
          <Button asChild size="sm" className="ml-auto rounded-full gap-1.5">
            <Link to="/rides/book">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Book a ride</span>
              <span className="sm:hidden">Book</span>
            </Link>
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 pb-32 space-y-3">
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && rides.length === 0 && (
          <Card className="p-10 text-center">
            <Car className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
            <p className="font-medium">No rides yet</p>
            <p className="text-sm text-muted-foreground mb-4">Your first trip will appear here.</p>
            <Button asChild className="rounded-full">
              <Link to="/rides/book">Book a ride</Link>
            </Button>
          </Card>
        )}
        {rides.map((r, i) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <Card
              className="p-4 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/rides/active/${r.id}`)}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{r.booking_reference}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {format(new Date(r.created_at), "MMM d, HH:mm")} · {r.ride_type}
                  </p>
                </div>
                <Badge className={statusColor[r.status] || "bg-muted text-foreground"}>
                  {r.status.replace("_", " ")}
                </Badge>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span className="truncate">{r.pickup_address}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-secondary mt-0.5 shrink-0" />
                  <span className="truncate">{r.dropoff_address}</span>
                </div>
              </div>
              {(r.actual_fare ?? r.estimated_fare) != null && (
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Receipt className="w-4 h-4" /> Fare
                  </span>
                  <span className="font-semibold">
                    {r.currency || "USD"} {(r.actual_fare ?? r.estimated_fare)?.toFixed(2)}
                  </span>
                </div>
              )}
            </Card>
          </motion.div>
        ))}
      </main>
    </div>
  );
}
