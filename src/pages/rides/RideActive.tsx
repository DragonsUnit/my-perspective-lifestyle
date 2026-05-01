import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, Car, Clock, Receipt, Phone, MessageSquare, Shield, Share2, Plus, X,
  CheckCircle2, MapPin, Loader2,
} from "lucide-react";
import { format } from "date-fns";
import RideBookingMap, { type LngLat } from "@/components/rides/RideBookingMap";
import { toast } from "sonner";

const STATUS_STEPS: { key: string; label: string }[] = [
  { key: "searching",       label: "Finding driver" },
  { key: "driver_assigned", label: "Driver on the way" },
  { key: "in_progress",     label: "On trip" },
  { key: "completed",       label: "Completed" },
];

const statusBadge: Record<string, string> = {
  completed: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  cancelled: "bg-destructive/15 text-destructive border-destructive/30",
  searching: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  driver_assigned: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  in_progress: "bg-violet-500/15 text-violet-600 border-violet-500/30",
};

export default function RideActive() {
  const { rideId } = useParams<{ rideId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ride, setRide] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [driverLoc, setDriverLoc] = useState<LngLat | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!rideId || !user?.id) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("ride_bookings").select("*")
        .eq("id", rideId).eq("user_id", user.id).maybeSingle();
      if (!cancelled) { setRide(data); setLoading(false); }
    })();

    const channel = supabase
      .channel(`ride-active-${rideId}`)
      .on("postgres_changes",
        { event: "UPDATE", schema: "public", table: "ride_bookings", filter: `id=eq.${rideId}` },
        (payload) => setRide((prev: any) => ({ ...prev, ...payload.new }))
      )
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "ride_location_updates", filter: `ride_id=eq.${rideId}` },
        (payload: any) => setDriverLoc({ lat: payload.new.latitude, lng: payload.new.longitude })
      )
      .subscribe();

    return () => { cancelled = true; supabase.removeChannel(channel); };
  }, [rideId, user?.id]);

  const pickup: LngLat | null = ride?.pickup_latitude ? { lat: ride.pickup_latitude, lng: ride.pickup_longitude } : null;
  const dropoff: LngLat | null = ride?.dropoff_latitude ? { lat: ride.dropoff_latitude, lng: ride.dropoff_longitude } : null;

  const stepIndex = Math.max(0, STATUS_STEPS.findIndex(s => s.key === ride?.status));

  const cancel = async () => {
    if (!ride) return;
    setCancelling(true);
    try {
      await supabase.from("ride_bookings").update({ status: "cancelled" } as any).eq("id", ride.id);
      toast.success("Ride cancelled");
      navigate("/rides/history");
    } catch { toast.error("Could not cancel"); } finally { setCancelling(false); }
  };

  const share = async () => {
    const text = `🚗 I'm on a trip with Aero — ${ride.pickup_address} → ${ride.dropoff_address}`;
    if (navigator.share) navigator.share({ title: "My Aero ride", text }).catch(() => {});
    else { await navigator.clipboard.writeText(text); toast.success("Trip details copied"); }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Car className="w-10 h-10 text-muted-foreground" />
        <p className="font-medium">Ride not found</p>
        <Button asChild variant="outline"><Link to="/rides/history">Back to history</Link></Button>
      </div>
    );
  }

  const statusKey = ride.status as string;
  const driverName = ride.driver_name || "Searching for driver…";
  const vehicle = [ride.vehicle_color, ride.vehicle_make, ride.vehicle_model].filter(Boolean).join(" ");

  return (
    <div className="fixed inset-0 bg-slate-950 overflow-hidden">
      <RideBookingMap pickup={pickup} dropoff={dropoff} driverLocation={driverLoc} dark />

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-20 p-3 sm:p-4">
        <div className="max-w-2xl mx-auto flex items-center gap-2">
          <Button
            size="icon" variant="secondary"
            onClick={() => navigate("/rides/history")}
            className="h-10 w-10 rounded-full bg-white/95 hover:bg-white text-slate-900 shadow-lg"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1 h-10 rounded-full bg-white/95 backdrop-blur-md shadow-lg px-4 flex items-center gap-2 text-slate-900">
            <Car className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold truncate">{ride.booking_reference || "Your ride"}</span>
            <Badge className={`ml-auto border ${statusBadge[statusKey] || "bg-muted"}`} variant="outline">
              {String(statusKey).replace(/_/g, " ")}
            </Badge>
          </div>
          <Button size="icon" variant="secondary" onClick={share} className="h-10 w-10 rounded-full bg-white/95 hover:bg-white text-slate-900 shadow-lg">
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Bottom sheet */}
      <motion.div
        initial={{ y: 220 }} animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 28 }}
        className="absolute left-0 right-0 bottom-0 z-20"
      >
        <div className="max-w-2xl mx-auto bg-background rounded-t-3xl shadow-2xl border-t border-border overflow-hidden">
          <div className="w-full pt-2.5 pb-1 flex justify-center">
            <div className="w-10 h-1.5 rounded-full bg-muted-foreground/30" />
          </div>

          <div className="px-4 pb-5 pt-2 space-y-4">
            {/* Status timeline */}
            <div className="flex items-center justify-between">
              {STATUS_STEPS.map((s, i) => {
                const done = i <= stepIndex;
                const current = i === stepIndex;
                return (
                  <div key={s.key} className="flex-1 flex items-center">
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition ${
                        done ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
                      } ${current ? "ring-4 ring-emerald-500/20" : ""}`}>
                        {done ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                      </div>
                      <span className={`mt-1 text-[10px] text-center leading-tight ${done ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                        {s.label}
                      </span>
                    </div>
                    {i < STATUS_STEPS.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-1 mb-4 rounded ${i < stepIndex ? "bg-emerald-500" : "bg-muted"}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Driver / search card */}
            <AnimatePresence mode="wait">
              {statusKey === "searching" ? (
                <motion.div
                  key="searching"
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3"
                >
                  <div className="w-12 h-12 rounded-full bg-amber-500/15 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-amber-600 animate-spin" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">Finding the best driver near you…</p>
                    <p className="text-xs text-muted-foreground">This usually takes under a minute.</p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="driver"
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center font-bold">
                      {driverName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{driverName}</p>
                      <p className="text-xs text-muted-foreground truncate">{vehicle || "Vehicle details on assignment"}</p>
                    </div>
                    {ride.license_plate && (
                      <div className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-mono tracking-wider shrink-0">
                        {ride.license_plate}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    <Button variant="outline" size="sm" className="rounded-xl gap-1.5"><Phone className="w-3.5 h-3.5" /> Call</Button>
                    <Button variant="outline" size="sm" className="rounded-xl gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> Chat</Button>
                    <Button variant="outline" size="sm" className="rounded-xl gap-1.5"><Shield className="w-3.5 h-3.5" /> Safety</Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Trip details */}
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <div className="mt-1 w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Pickup</p>
                  <p className="text-sm font-medium truncate">{ride.pickup_address}</p>
                </div>
              </div>
              <div className="ml-1 border-l-2 border-dashed border-muted h-3" />
              <div className="flex items-start gap-2.5">
                <div className="mt-1 w-2.5 h-2.5 rounded-sm bg-orange-500" />
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Destination</p>
                  <p className="text-sm font-medium truncate">{ride.dropoff_address}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border text-xs">
                <div>
                  <p className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />Booked</p>
                  <p className="font-semibold">{format(new Date(ride.created_at), "HH:mm")}</p>
                </div>
                <div>
                  <p className="text-muted-foreground flex items-center gap-1"><Car className="w-3 h-3" />Type</p>
                  <p className="font-semibold capitalize">{ride.ride_type}</p>
                </div>
                <div>
                  <p className="text-muted-foreground flex items-center gap-1"><Receipt className="w-3 h-3" />Fare</p>
                  <p className="font-semibold">
                    {ride.currency || "USD"} {(ride.actual_fare ?? ride.estimated_fare ?? 0).toFixed?.(2) ?? "0.00"}
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2">
              {["completed", "cancelled"].includes(statusKey) ? (
                <>
                  <Button asChild className="rounded-2xl h-11 bg-gradient-to-r from-emerald-500 to-teal-500 text-white col-span-2">
                    <Link to="/rides/book"><Plus className="w-4 h-4 mr-1.5" /> Book another ride</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={cancel} disabled={cancelling} variant="outline" className="rounded-2xl h-11 text-destructive border-destructive/30 hover:bg-destructive/10">
                    {cancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : <><X className="w-4 h-4 mr-1.5" /> Cancel ride</>}
                  </Button>
                  <Button asChild className="rounded-2xl h-11 bg-gradient-to-r from-emerald-500 to-teal-500 text-white">
                    <Link to="/rides/book"><Plus className="w-4 h-4 mr-1.5" /> New ride</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
