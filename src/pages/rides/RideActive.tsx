import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin, Car, Clock, Receipt, User, Plus } from "lucide-react";
import { format } from "date-fns";

export default function RideActive() {
  const { rideId } = useParams<{ rideId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ride, setRide] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!rideId || !user?.id) return;
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase
        .from("ride_bookings")
        .select("*")
        .eq("id", rideId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!cancelled) {
        setRide(data);
        setLoading(false);
      }
    };
    load();

    // Realtime updates for status changes
    const channel = supabase
      .channel(`ride-active-${rideId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "ride_bookings", filter: `id=eq.${rideId}` },
        (payload) => setRide(payload.new),
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [rideId, user?.id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Car className="w-10 h-10 text-muted-foreground" />
        <p className="font-medium">Ride not found</p>
        <Button asChild variant="outline">
          <Link to="/rides/history">Back to history</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/rides/history")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <Car className="w-5 h-5 text-primary" />
          <h1 className="font-display text-lg font-bold truncate">{ride.booking_reference}</h1>
          <Badge className="ml-auto">{String(ride.status).replace("_", " ")}</Badge>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 pb-32 space-y-4">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-5 space-y-3">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-primary mt-1" />
              <div>
                <p className="text-xs text-muted-foreground">Pickup</p>
                <p className="font-medium">{ride.pickup_address}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-secondary mt-1" />
              <div>
                <p className="text-xs text-muted-foreground">Drop-off</p>
                <p className="font-medium">{ride.dropoff_address}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <Card className="p-5 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Booked
            </p>
            <p className="font-medium">{format(new Date(ride.created_at), "MMM d, HH:mm")}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Car className="w-3.5 h-3.5" /> Type
            </p>
            <p className="font-medium capitalize">{ride.ride_type}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <User className="w-3.5 h-3.5" /> Driver
            </p>
            <p className="font-medium">{ride.driver_id ? "Assigned" : "Searching…"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Receipt className="w-3.5 h-3.5" /> Fare
            </p>
            <p className="font-medium">
              {ride.currency || "USD"}{" "}
              {(ride.actual_fare ?? ride.estimated_fare ?? 0).toFixed?.(2) ?? "0.00"}
            </p>
          </div>
        </Card>

        <Button asChild className="w-full rounded-full gap-2 bg-gradient-to-r from-primary to-accent">
          <Link to="/rides/book">
            <Plus className="w-4 h-4" />
            Book another ride
          </Link>
        </Button>
        <Button asChild variant="outline" className="w-full rounded-full">
          <Link to="/rides/history">View all rides</Link>
        </Button>
      </main>
    </div>
  );
}
