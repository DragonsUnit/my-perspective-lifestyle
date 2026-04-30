import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { z } from "zod";
import { MapPin, Navigation, Car, Heart, Volume2, Route, Star, ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import RideBookMiniMap from "@/components/rides/RideBookMiniMap";

const RIDE_TYPES = [
  { id: "standard", label: "Standard", icon: Car, color: "from-blue-500 to-blue-600" },
  { id: "comfort", label: "Comfort", icon: Heart, color: "from-pink-500 to-rose-500" },
  { id: "quiet", label: "Quiet", icon: Volume2, color: "from-indigo-500 to-purple-500" },
  { id: "scenic", label: "Scenic", icon: Route, color: "from-emerald-500 to-teal-500" },
  { id: "premium", label: "Premium", icon: Star, color: "from-amber-500 to-orange-500" },
];

const bookingSchema = z.object({
  pickup: z.string().trim().min(3, "Pickup is too short").max(200, "Pickup is too long"),
  dropoff: z.string().trim().min(3, "Destination is too short").max(200, "Destination is too long"),
  rideType: z.enum(["standard", "comfort", "quiet", "scenic", "premium"]),
  notes: z.string().trim().max(300, "Notes too long").optional(),
});

const RideBook = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [rideType, setRideType] = useState<typeof RIDE_TYPES[number]["id"]>("standard");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not available");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPickup(`Lat ${pos.coords.latitude.toFixed(4)}, Lng ${pos.coords.longitude.toFixed(4)}`);
        toast.success("Pickup set to current location");
      },
      () => toast.error("Unable to read location")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to book");
      navigate("/auth");
      return;
    }

    const parsed = bookingSchema.safeParse({ pickup, dropoff, rideType, notes });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from("ride_bookings")
        .insert({
          user_id: user.id,
          pickup_address: parsed.data.pickup,
          pickup_latitude: 0,
          pickup_longitude: 0,
          dropoff_address: parsed.data.dropoff,
          dropoff_latitude: 0,
          dropoff_longitude: 0,
          ride_type: parsed.data.rideType,
          status: "searching",
          estimated_fare: 0,
          notes: parsed.data.notes || null,
        } as any)
        .select("id")
        .single();

      if (error) throw error;
      toast.success("Searching for nearby drivers…");
      navigate(`/rides/active/${data.id}`);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Could not start ride");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30 pb-32">
      <div className="max-w-2xl mx-auto px-4 pt-8">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Book a ride
            </h1>
            <p className="text-sm text-muted-foreground">Quickly start a new trip</p>
          </div>
        </div>

        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="rounded-3xl border bg-card/80 backdrop-blur-xl p-6 space-y-5 shadow-elegant"
        >
          <div className="space-y-2">
            <Label htmlFor="pickup">Pickup</Label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="pickup"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="Where should we pick you up?"
                className="pl-9 pr-28"
                maxLength={200}
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={useCurrentLocation}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 text-xs"
              >
                Use current
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dropoff">Destination</Label>
            <div className="relative">
              <Navigation className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="dropoff"
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                placeholder="Where to?"
                className="pl-9"
                maxLength={200}
                required
              />
            </div>
          </div>

          <RideBookMiniMap pickup={pickup} dropoff={dropoff} />

          <div className="space-y-2">
            <Label>Ride type</Label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {RIDE_TYPES.map((t) => {
                const Icon = t.icon;
                const active = rideType === t.id;
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => setRideType(t.id as any)}
                    className={cn(
                      "flex flex-col items-center gap-1 p-3 rounded-2xl border text-xs transition-all",
                      active
                        ? "border-primary bg-primary/10 text-foreground shadow-sm scale-[1.02]"
                        : "border-border bg-background/50 text-muted-foreground hover:border-primary/50"
                    )}
                  >
                    <div className={cn("w-8 h-8 rounded-full bg-gradient-to-br flex items-center justify-center text-white", t.color)}>
                      <Icon className="w-4 h-4" />
                    </div>
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes for driver (optional)</Label>
            <Input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Meet at lobby"
              maxLength={300}
            />
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-12 text-base bg-gradient-to-r from-primary via-secondary to-accent text-white shadow-glow"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Starting…</>
            ) : (
              <>Find a driver</>
            )}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            By booking you agree to our terms and the driver safety policy.
          </p>
        </motion.form>
      </div>
    </div>
  );
};

export default RideBook;
