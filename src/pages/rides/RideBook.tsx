import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Car, Crown, Leaf, Locate, MapPin, Navigation, Clock, Loader2, ChevronUp, ChevronDown,
  CreditCard, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import RideBookingMap, { type LngLat, type RouteInfo } from "@/components/rides/RideBookingMap";
import AddressAutocomplete from "@/components/rides/AddressAutocomplete";

type RideClassId = "standard" | "comfort" | "xl" | "premium" | "eco";
interface RideClass {
  id: RideClassId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  baseFare: number;        // USD base
  perKm: number;
  perMin: number;
  capacity: number;
  etaBoostMin: number;
}

const RIDE_CLASSES: RideClass[] = [
  { id: "standard", label: "Aero Go",      desc: "Affordable everyday rides", icon: Car,        baseFare: 1.5, perKm: 0.85, perMin: 0.18, capacity: 4, etaBoostMin: 3 },
  { id: "comfort",  label: "Aero Comfort", desc: "Newer cars, extra legroom", icon: Sparkles,   baseFare: 2.2, perKm: 1.10, perMin: 0.22, capacity: 4, etaBoostMin: 4 },
  { id: "xl",       label: "Aero XL",      desc: "Up to 6 seats, group ride", icon: Car,        baseFare: 3.0, perKm: 1.35, perMin: 0.26, capacity: 6, etaBoostMin: 6 },
  { id: "premium",  label: "Aero Black",   desc: "Premium cars, top drivers", icon: Crown,      baseFare: 4.5, perKm: 1.95, perMin: 0.35, capacity: 4, etaBoostMin: 5 },
  { id: "eco",      label: "Aero Green",   desc: "Hybrid & EV vehicles",      icon: Leaf,       baseFare: 1.8, perKm: 0.95, perMin: 0.20, capacity: 4, etaBoostMin: 4 },
];

const fmtMoney = (n: number) => `$${n.toFixed(2)}`;
const fmtMin = (n: number) => `${Math.max(1, Math.round(n))} min`;
const fmtKm = (n: number) => `${n.toFixed(1)} km`;

export default function RideBook() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [pickupText, setPickupText] = useState("");
  const [dropoffText, setDropoffText] = useState("");
  const [pickup, setPickup] = useState<LngLat | null>(null);
  const [dropoff, setDropoff] = useState<LngLat | null>(null);

  const [route, setRoute] = useState<RouteInfo>({ distanceKm: 0, durationMin: 0, geometry: null });
  const [rideClass, setRideClass] = useState<RideClassId>("standard");
  const [sheetExpanded, setSheetExpanded] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);

  // Auto-detect current location on mount
  useEffect(() => {
    if (pickup || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPickup({ lng: pos.coords.longitude, lat: pos.coords.latitude });
        setPickupText("Current location");
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const useCurrent = () => {
    if (!navigator.geolocation) return toast.error("Geolocation not available");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPickup({ lng: pos.coords.longitude, lat: pos.coords.latitude });
        setPickupText("Current location");
        setLocating(false);
        toast.success("Pickup set to current location");
      },
      () => { setLocating(false); toast.error("Unable to read location"); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const fareFor = (rc: RideClass) => {
    if (!route.distanceKm) return rc.baseFare;
    return rc.baseFare + rc.perKm * route.distanceKm + rc.perMin * route.durationMin;
  };
  const etaFor = (rc: RideClass) => 2 + rc.etaBoostMin; // pickup ETA estimate

  const selected = useMemo(() => RIDE_CLASSES.find(r => r.id === rideClass)!, [rideClass]);
  const canBook = !!pickup && !!dropoff && route.distanceKm > 0;

  const confirmRide = async () => {
    if (!user) { toast.error("Please sign in to book"); navigate("/auth"); return; }
    if (!canBook || !pickup || !dropoff) { toast.error("Set pickup and destination"); return; }
    setSubmitting(true);
    try {
      const fare = fareFor(selected);
      const { data, error } = await supabase
        .from("ride_bookings")
        .insert({
          user_id: user.id,
          pickup_address: pickupText || "Pickup",
          pickup_latitude: pickup.lat,
          pickup_longitude: pickup.lng,
          dropoff_address: dropoffText || "Destination",
          dropoff_latitude: dropoff.lat,
          dropoff_longitude: dropoff.lng,
          ride_type: rideClass === "premium" ? "premium" : rideClass === "eco" ? "scenic" : rideClass === "xl" ? "comfort" : rideClass,
          status: "searching",
          estimated_fare: Number(fare.toFixed(2)),
          estimated_duration_minutes: Math.round(route.durationMin),
        } as any)
        .select("id")
        .single();
      if (error) throw error;
      toast.success("Searching for nearby drivers…");
      navigate(`/rides/active/${data.id}`);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Could not start ride");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950 overflow-hidden">
      {/* Map */}
      <RideBookingMap pickup={pickup} dropoff={dropoff} onRoute={setRoute} dark />

      {/* Top controls */}
      <div className="absolute top-0 left-0 right-0 z-20 p-3 sm:p-4 pointer-events-none">
        <div className="max-w-2xl mx-auto pointer-events-auto">
          <div className="flex items-center gap-2 mb-3">
            <Button
              size="icon"
              variant="secondary"
              onClick={() => navigate(-1)}
              className="h-10 w-10 rounded-full bg-white/95 hover:bg-white text-slate-900 shadow-lg"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="flex-1 h-10 rounded-full bg-white/95 backdrop-blur-md shadow-lg px-4 flex items-center gap-2 text-slate-900">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-semibold">Book a ride</span>
              {route.distanceKm > 0 && (
                <span className="ml-auto text-xs font-medium text-slate-600">
                  {fmtKm(route.distanceKm)} · {fmtMin(route.durationMin)}
                </span>
              )}
            </div>
          </div>

          {/* Address inputs card */}
          <motion.div
            initial={{ y: -12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 p-3 space-y-2"
          >
            <div className="flex items-stretch gap-3">
              {/* Connector */}
              <div className="flex flex-col items-center pt-3 pb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
                <div className="w-px flex-1 bg-slate-300 dark:bg-slate-700 my-1" />
                <div className="w-2.5 h-2.5 rounded-sm bg-orange-500 ring-4 ring-orange-500/20" />
              </div>
              <div className="flex-1 space-y-1.5">
                <AddressAutocomplete
                  value={pickupText}
                  onChange={(t) => { setPickupText(t); if (!t) setPickup(null); }}
                  onSelect={(s) => { setPickup({ lng: s.lng, lat: s.lat }); setPickupText(s.label); }}
                  placeholder="Pickup location"
                  proximity={pickup}
                  rightSlot={
                    <Button
                      type="button" variant="ghost" size="sm"
                      onClick={useCurrent}
                      className="h-8 rounded-lg gap-1 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10"
                    >
                      {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Locate className="w-3.5 h-3.5" />}
                      Current
                    </Button>
                  }
                />
                <AddressAutocomplete
                  value={dropoffText}
                  onChange={(t) => { setDropoffText(t); if (!t) setDropoff(null); }}
                  onSelect={(s) => { setDropoff({ lng: s.lng, lat: s.lat }); setDropoffText(s.label); }}
                  placeholder="Where to?"
                  proximity={pickup}
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom sheet */}
      <motion.div
        initial={{ y: 200 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 28 }}
        className="absolute left-0 right-0 bottom-0 z-20"
      >
        <div className="max-w-2xl mx-auto bg-background rounded-t-3xl shadow-2xl border-t border-border overflow-hidden">
          {/* Drag handle */}
          <button
            onClick={() => setSheetExpanded(v => !v)}
            className="w-full pt-2.5 pb-1 flex flex-col items-center group"
            aria-label="Toggle sheet"
          >
            <div className="w-10 h-1.5 rounded-full bg-muted-foreground/30 group-hover:bg-muted-foreground/50 transition-colors" />
          </button>

          <div className="px-4 pb-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Car className="w-4 h-4 text-emerald-500" />
                Choose a ride
              </h2>
              <button
                onClick={() => setSheetExpanded(v => !v)}
                className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
              >
                {sheetExpanded ? <>Collapse <ChevronDown className="w-3.5 h-3.5" /></> : <>Expand <ChevronUp className="w-3.5 h-3.5" /></>}
              </button>
            </div>

            <AnimatePresence initial={false}>
              {sheetExpanded && (
                <motion.div
                  key="list"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-1.5 max-h-[42vh] overflow-y-auto pr-1 -mr-1 py-1">
                    {RIDE_CLASSES.map((rc) => {
                      const Icon = rc.icon;
                      const active = rideClass === rc.id;
                      const fare = fareFor(rc);
                      const eta = etaFor(rc);
                      return (
                        <button
                          key={rc.id}
                          type="button"
                          onClick={() => setRideClass(rc.id)}
                          className={cn(
                            "w-full text-left rounded-2xl p-3 border transition-all flex items-center gap-3",
                            active
                              ? "border-emerald-500 bg-emerald-500/10 shadow-sm"
                              : "border-border bg-card hover:border-emerald-500/40 hover:bg-accent/40"
                          )}
                        >
                          <div className={cn(
                            "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                            active ? "bg-emerald-500 text-white" : "bg-muted text-foreground"
                          )}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm">{rc.label}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">{rc.capacity} seats</span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{rc.desc}</p>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" /> {fmtMin(eta)} pickup
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-sm">{canBook ? fmtMoney(fare) : "—"}</p>
                            {canBook && route.durationMin > 0 && (
                              <p className="text-[10px] text-muted-foreground">{fmtMin(route.durationMin)} trip</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Payment + confirm */}
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-xs px-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Card •• 4242</span>
                </div>
                {canBook && (
                  <span className="text-muted-foreground">
                    <Navigation className="w-3 h-3 inline -mt-0.5 mr-0.5" />
                    {fmtKm(route.distanceKm)} · {fmtMin(route.durationMin)}
                  </span>
                )}
              </div>

              <Button
                onClick={confirmRide}
                disabled={!canBook || submitting}
                className="w-full h-12 rounded-2xl text-base font-semibold bg-gradient-to-r from-emerald-500 via-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg disabled:opacity-50"
              >
                {submitting ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Finding driver…</>
                ) : canBook ? (
                  <>Confirm {selected.label} · {fmtMoney(fareFor(selected))}</>
                ) : (
                  <>Set pickup & destination</>
                )}
              </Button>

              <p className="text-[10px] text-center text-muted-foreground">
                By confirming you agree to Aero's terms & driver safety policy.
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Empty state hint */}
      {!pickup && !dropoff && (
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-10 pointer-events-none flex justify-center">
          <div className="bg-black/60 backdrop-blur-md text-white text-xs px-4 py-2 rounded-full flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            Enter your pickup and destination to see fares
          </div>
        </div>
      )}
    </div>
  );
}
