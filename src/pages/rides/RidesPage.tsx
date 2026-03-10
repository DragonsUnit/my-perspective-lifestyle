import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";
import {
  MapPin, Navigation, Car, Clock, Star, Music, MessageSquare,
  Phone, Shield, Send, ChevronRight, X, Loader2,
  Volume2, Route, Zap, Heart, Check,
  User, ShieldCheck, Share2, Copy, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import RideChatPanel from "@/components/rides/RideChatPanel";
import { SafetyRatingForm } from "@/components/rides/DriverSafetyRating";
import RideProgressTracker from "@/components/rides/RideProgressTracker";
import RideETACountdown from "@/components/rides/RideETACountdown";
import FloatingParticles from "@/components/rides/FloatingParticles";

// Types
interface Driver {
  id: string;
  full_name: string;
  avatar_url: string | null;
  vehicle_type: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_color: string;
  license_plate: string;
  music_preference: string[];
  driving_style: string;
  languages: string[];
  bio: string;
  average_rating: number;
  total_rides: number;
  distance_km: number;
  mood_score: number;
  eta_minutes: number;
  accepts_pets: boolean;
  child_seat_available: boolean;
}

interface RideBooking {
  id: string;
  status: string;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  dropoff_address: string;
  dropoff_latitude: number;
  dropoff_longitude: number;
  estimated_fare: number;
  estimated_duration_minutes: number;
  driver_id: string;
  ride_drivers?: Driver;
  booking_reference: string;
  ride_type: string;
  route_preference: string;
}

type RideStep = "idle" | "pickup" | "destination" | "finding_drivers" | "select_driver" | "confirming" | "active" | "completed";

const RIDE_TYPES = [
  { id: "standard", label: "Standard", icon: Car, desc: "Affordable everyday ride", color: "from-blue-500 to-blue-600" },
  { id: "comfort", label: "Comfort", icon: Heart, desc: "Spacious & smooth", color: "from-pink-500 to-rose-500" },
  { id: "quiet", label: "Quiet", icon: Volume2, desc: "Calm, peaceful ride", color: "from-indigo-500 to-purple-500" },
  { id: "scenic", label: "Scenic", icon: Route, desc: "Beautiful route", color: "from-emerald-500 to-teal-500" },
  { id: "premium", label: "Premium", icon: Star, desc: "Luxury experience", color: "from-amber-500 to-orange-500" },
];

const MOODS = [
  { id: "relaxed", label: "Relaxed", emoji: "😌", bg: "from-sky-400/20 to-blue-400/20" },
  { id: "tired", label: "Tired", emoji: "😴", bg: "from-indigo-400/20 to-purple-400/20" },
  { id: "energetic", label: "Energetic", emoji: "⚡", bg: "from-yellow-400/20 to-orange-400/20" },
  { id: "stressed", label: "Stressed", emoji: "😤", bg: "from-red-400/20 to-pink-400/20" },
  { id: "happy", label: "Happy", emoji: "😊", bg: "from-green-400/20 to-emerald-400/20" },
];

const QUICK_DESTINATIONS = [
  { name: "Bandaranaike Airport", lat: 7.1808, lng: 79.8842, address: "Katunayake, Sri Lanka", emoji: "✈️" },
  { name: "Galle Face Beach", lat: 6.9220, lng: 79.8440, address: "Galle Face, Colombo", emoji: "🏖️" },
  { name: "Mount Lavinia Beach", lat: 6.8365, lng: 79.8634, address: "Mount Lavinia, Sri Lanka", emoji: "🌊" },
  { name: "Gangaramaya Temple", lat: 6.9167, lng: 79.8563, address: "61 Sri Jinarathana Road", emoji: "🛕" },
];

// Stagger container
const stagger = {
  animate: { transition: { staggerChildren: 0.08 } },
};
const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } },
};

const RidesPage = () => {
  const { user } = useAuth();
  const [step, setStep] = useState<RideStep>("idle");
  const [pickup, setPickup] = useState({ address: "", lat: 6.9271, lng: 79.8612, name: "" });
  const [dropoff, setDropoff] = useState({ address: "", lat: 0, lng: 0, name: "" });
  const [rideType, setRideType] = useState("standard");
  const [mood, setMood] = useState("relaxed");
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [activeRide, setActiveRide] = useState<RideBooking | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: string; text: string }[]>([
    { role: "assistant", text: "Hey! 👋 Where would you like to go? I'll find the perfect ride for your mood." },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [driverChatOpen, setDriverChatOpen] = useState(false);
  const [safetyRatingOpen, setSafetyRatingOpen] = useState(false);
  const [showShareTrip, setShowShareTrip] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  // Initialize Mapbox
  useEffect(() => {
    const initMap = async () => {
      const mapboxgl = (await import("mapbox-gl")).default;
      await import("mapbox-gl/dist/mapbox-gl.css");
      const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || "pk.demo";
      try {
        const { data } = await supabase.functions.invoke("get-weather", { body: { action: "get_mapbox_token" } });
        if (data?.token) mapboxgl.accessToken = data.token;
        else mapboxgl.accessToken = token;
      } catch { mapboxgl.accessToken = token; }

      if (!mapRef.current || mapInstanceRef.current) return;
      const map = new mapboxgl.Map({
        container: mapRef.current,
        style: "mapbox://styles/mapbox/dark-v11",
        center: [79.8612, 6.9271],
        zoom: 13, pitch: 45, bearing: -17.6,
      });

      map.on("load", () => {
        map.addSource("route", { type: "geojson", data: { type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} } });
        // Route glow
        map.addLayer({ id: "route-glow", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#00897B", "line-width": 12, "line-opacity": 0.15, "line-blur": 8 } });
        map.addLayer({ id: "route-line", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#00897B", "line-width": 4, "line-opacity": 0.9 } });
        // Animated dash overlay
        map.addLayer({ id: "route-dash", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": 2, "line-dasharray": [0, 4, 3], "line-opacity": 0.5 } });
        // 3D buildings
        const layers = map.getStyle()?.layers;
        const labelLayerId = layers?.find((l: any) => l.type === "symbol" && l.layout?.["text-field"])?.id;
        map.addLayer({
          id: "3d-buildings", source: "composite", "source-layer": "building",
          filter: ["==", "extrude", "true"], type: "fill-extrusion", minzoom: 13,
          paint: { "fill-extrusion-color": "#1a1a2e", "fill-extrusion-height": ["get", "height"], "fill-extrusion-base": ["get", "min_height"], "fill-extrusion-opacity": 0.6 },
        }, labelLayerId);
      });

      mapInstanceRef.current = map;
    };
    initMap();
    return () => { mapInstanceRef.current?.remove(); mapInstanceRef.current = null; };
  }, []);

  // Check for active ride on load
  useEffect(() => {
    if (!user) return;
    const checkActive = async () => {
      const { data } = await supabase.functions.invoke("ride-service", { body: { action: "get_active_ride", userId: user.id } });
      if (data?.ride) { setActiveRide(data.ride); setStep("active"); }
    };
    checkActive();
  }, [user]);

  // Realtime ride status updates
  useEffect(() => {
    if (!activeRide) return;
    const channel = supabase
      .channel(`ride-${activeRide.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "ride_bookings", filter: `id=eq.${activeRide.id}` }, (payload) => {
        setActiveRide(prev => prev ? { ...prev, ...payload.new } : null);
        if (payload.new.status === "completed") { setStep("completed"); toast.success("Ride completed! 🎉"); }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activeRide?.id]);

  // Realtime driver location
  useEffect(() => {
    if (!activeRide?.driver_id) return;
    const channel = supabase
      .channel(`driver-track-${activeRide.driver_id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ride_location_updates", filter: `ride_id=eq.${activeRide.id}` }, (payload) => {
        updateDriverMarker(payload.new.latitude, payload.new.longitude, payload.new.heading);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activeRide?.id, activeRide?.driver_id]);

  const updateDriverMarker = (lat: number, lng: number, heading?: number) => {
    if (!mapInstanceRef.current) return;
    const mapboxgl = (window as any).mapboxgl;
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];
    const el = document.createElement("div");
    el.innerHTML = `<div style="width:48px;height:48px;position:relative"><div style="position:absolute;inset:0;border-radius:50%;background:#00897B;opacity:0.25;animation:pulse-ring 2s ease-out infinite"></div><div style="position:absolute;inset:6px;background:linear-gradient(135deg,#00897B,#FF6D00);border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 4px 20px rgba(0,0,0,0.4);transform:rotate(${heading || 0}deg)"><span style="font-size:18px">🚗</span></div></div>`;
    if (mapboxgl?.Marker) {
      const marker = new mapboxgl.Marker(el).setLngLat([lng, lat]).addTo(mapInstanceRef.current);
      markersRef.current.push(marker);
      mapInstanceRef.current.easeTo({ center: [lng, lat], duration: 1000 });
    }
  };

  const findDrivers = async () => {
    if (!dropoff.lat) { toast.error("Please set a destination"); return; }
    setIsLoading(true);
    setStep("finding_drivers");
    setChatMessages(prev => [...prev, { role: "assistant", text: `Searching for the perfect ${rideType} driver matching your ${mood} mood... 🔍` }]);
    try {
      const { data, error } = await supabase.functions.invoke("ride-service", {
        body: { action: "find_drivers", pickupLat: pickup.lat, pickupLng: pickup.lng, mood, energyLevel: 5, rideType, musicPref: rideType === "quiet" ? "ambient" : undefined },
      });
      if (error) throw error;
      setDrivers(data?.drivers || []);
      setStep("select_driver");
      if (data?.drivers?.length) {
        const top = data.drivers[0];
        setChatMessages(prev => [...prev, { role: "assistant", text: `Found ${data.drivers.length} drivers! My top pick is **${top.full_name}** — ${top.driving_style} driver, ${top.eta_minutes} min away, rated ${top.average_rating}⭐` }]);
      } else {
        setChatMessages(prev => [...prev, { role: "assistant", text: "No drivers available right now. Try again in a moment? 🙏" }]);
      }
    } catch { toast.error("Couldn't find drivers"); setStep("destination"); }
    finally { setIsLoading(false); }
  };

  const bookRide = async (driver: Driver) => {
    if (!user) { toast.error("Please sign in first"); return; }
    setIsLoading(true); setSelectedDriver(driver);
    setChatMessages(prev => [...prev, { role: "assistant", text: `Booking your ride with ${driver.full_name}... 🚗✨` }]);
    try {
      const { data, error } = await supabase.functions.invoke("ride-service", {
        body: {
          action: "book_ride", userId: user.id, driverId: driver.id,
          pickup: { address: pickup.address || "Current Location", lat: pickup.lat, lng: pickup.lng, name: pickup.name },
          dropoff: { address: dropoff.address, lat: dropoff.lat, lng: dropoff.lng, name: dropoff.name },
          rideType, routePreference: mood === "tired" || mood === "stressed" ? "avoid_highways" : rideType === "scenic" ? "scenic" : "balanced",
          mood, energy: 5, conversationPref: mood === "tired" ? "quiet" : "friendly",
        },
      });
      if (error) throw error;
      setActiveRide({ ...data.booking, ride_drivers: driver }); setStep("active");
      setChatMessages(prev => [...prev, { role: "assistant", text: `Ride booked! 🎉 ${driver.full_name} is on the way in their ${driver.vehicle_color} ${driver.vehicle_make} ${driver.vehicle_model}. ETA: ${driver.eta_minutes} min. Fare: ~$${data.estimatedFare}.` }]);
      toast.success("Ride booked!", { description: `${driver.full_name} is on the way!` });
    } catch { toast.error("Failed to book ride"); setStep("select_driver"); }
    finally { setIsLoading(false); }
  };

  const cancelRide = async () => {
    if (!activeRide) return;
    try {
      await supabase.functions.invoke("ride-service", { body: { action: "update_status", rideId: activeRide.id, status: "cancelled" } });
      setActiveRide(null); setStep("idle");
      setChatMessages(prev => [...prev, { role: "assistant", text: "Ride cancelled. Let me know when you're ready! 🤗" }]);
    } catch { toast.error("Failed to cancel"); }
  };

  const setDestination = (name: string, lat: number, lng: number, address: string) => {
    setDropoff({ address, lat, lng, name }); setStep("destination");
    setChatMessages(prev => [...prev, { role: "assistant", text: `Great choice — ${name}! How are you feeling? This helps me match the perfect driver.` }]);
    if (mapInstanceRef.current) {
      const source = mapInstanceRef.current.getSource("route");
      if (source) source.setData({ type: "Feature", geometry: { type: "LineString", coordinates: [[pickup.lng, pickup.lat], [lng, lat]] }, properties: {} });
      mapInstanceRef.current.fitBounds([[pickup.lng, pickup.lat], [lng, lat]], { padding: 80 });
    }
  };

  const shareTrip = () => {
    const text = activeRide
      ? `🚗 I'm riding with Aero! From ${activeRide.pickup_address} to ${activeRide.dropoff_address}. Track me live!`
      : "Check out Aero Rides — mood-aware travel!";
    if (navigator.share) {
      navigator.share({ title: "Aero Rides", text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Trip details copied to clipboard!");
    }
    setShowShareTrip(false);
  };

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Pulse animation style */}
      <style>{`@keyframes pulse-ring { 0% { transform: scale(1); opacity: 0.3; } 100% { transform: scale(2.2); opacity: 0; } }`}</style>

      {/* Map */}
      <div className="flex-1 relative">
        <div ref={mapRef} className="absolute inset-0" />

        {/* Top bar */}
        <div className="absolute top-4 left-4 right-4 z-10">
          <motion.div
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="bg-card/90 backdrop-blur-xl rounded-2xl border border-border/50 p-4 shadow-2xl"
          >
            <div className="flex items-center gap-3 mb-3">
              <motion.div
                className="w-3 h-3 rounded-full bg-green-500"
                animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              />
              <Input
                placeholder="Pickup location..."
                value={pickup.address || "Current Location"}
                onChange={(e) => setPickup(prev => ({ ...prev, address: e.target.value }))}
                className="border-none bg-transparent text-sm font-medium focus-visible:ring-0 p-0 h-auto"
              />
            </div>
            <motion.div className="h-px bg-border/50 mx-3" layoutId="divider" />
            <div className="flex items-center gap-3 mt-3">
              <div className="w-3 h-3 rounded-full bg-secondary" />
              <Input
                placeholder="Where to?"
                value={dropoff.address}
                onChange={(e) => setDropoff(prev => ({ ...prev, address: e.target.value }))}
                className="border-none bg-transparent text-sm font-medium focus-visible:ring-0 p-0 h-auto"
              />
            </div>
          </motion.div>
        </div>

        {/* Active ride bottom overlay */}
        <AnimatePresence>
          {step === "active" && activeRide && (
            <motion.div
              initial={{ y: 100, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 100, opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 200, damping: 24 }}
              className="absolute bottom-4 left-4 right-4 z-10"
            >
              <div className="bg-card/95 backdrop-blur-xl rounded-2xl border border-border/50 p-4 shadow-2xl relative overflow-hidden">
                <FloatingParticles count={4} />

                {/* Progress tracker */}
                <div className="mb-3">
                  <RideProgressTracker status={activeRide.status} />
                </div>

                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <motion.div
                      className="w-2 h-2 rounded-full bg-green-500"
                      animate={{ scale: [1, 1.5, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    />
                    <span className="text-xs font-bold text-primary uppercase tracking-wider">
                      {activeRide.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">{activeRide.booking_reference}</span>
                </div>

                {selectedDriver && (
                  <div className="flex items-center gap-3">
                    <motion.div
                      className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold text-lg relative"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {selectedDriver.full_name[0]}
                      <motion.div
                        className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-green-500 border-2 border-card"
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                      />
                    </motion.div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{selectedDriver.full_name}</p>
                      <p className="text-xs text-muted-foreground">{selectedDriver.vehicle_color} {selectedDriver.vehicle_make} • {selectedDriver.license_plate}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Button size="icon" variant="outline" onClick={() => setDriverChatOpen(true)} className="rounded-full h-9 w-9"><MessageSquare className="w-3.5 h-3.5" /></Button>
                      </motion.div>
                      <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Button size="icon" variant="outline" className="rounded-full h-9 w-9"><Phone className="w-3.5 h-3.5" /></Button>
                      </motion.div>
                      <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Button size="icon" variant="outline" onClick={shareTrip} className="rounded-full h-9 w-9"><Share2 className="w-3.5 h-3.5" /></Button>
                      </motion.div>
                      <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Button size="icon" variant="destructive" onClick={cancelRide} className="rounded-full h-9 w-9"><X className="w-3.5 h-3.5" /></Button>
                      </motion.div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-border/50">
                  <div className="text-center">
                    <RideETACountdown etaMinutes={activeRide.estimated_duration_minutes} status={activeRide.status} />
                  </div>
                  <div className="text-center flex flex-col items-center justify-center">
                    <motion.p
                      className="text-xl font-bold text-foreground"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      ${activeRide.estimated_fare}
                    </motion.p>
                    <p className="text-[10px] text-muted-foreground">Est. Fare</p>
                  </div>
                  <div className="text-center flex flex-col items-center justify-center">
                    <motion.p
                      className="text-xl font-bold text-foreground capitalize"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 300, delay: 0.1 }}
                    >
                      {activeRide.ride_type}
                    </motion.p>
                    <p className="text-[10px] text-muted-foreground">Type</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right Panel */}
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 150, damping: 20 }}
        className="w-[420px] border-l border-border bg-card/50 backdrop-blur-xl flex flex-col shrink-0 overflow-hidden relative"
      >
        <FloatingParticles count={3} />

        {/* Header */}
        <motion.div
          className="p-4 border-b border-border/50 bg-gradient-to-r from-primary/5 via-accent/5 to-transparent relative overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center gap-3">
            <motion.div
              className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20"
              animate={isLoading ? { rotate: [0, 360] } : { scale: [1, 1.05, 1] }}
              transition={isLoading ? { repeat: Infinity, duration: 1, ease: "linear" } : { repeat: Infinity, duration: 3, ease: "easeInOut" }}
            >
              <img src={logo} alt="Aero" className="w-7 h-7 rounded-full" />
            </motion.div>
            <div>
              <h3 className="font-display font-bold text-sm text-foreground">Aero Rides</h3>
              <div className="flex items-center gap-1">
                <motion.div
                  className="w-1.5 h-1.5 rounded-full bg-green-500"
                  animate={{ opacity: [1, 0.4, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                />
                <p className="text-[11px] text-muted-foreground">Your mood-aware travel companion</p>
              </div>
            </div>
            {step === "active" && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="ml-auto"
              >
                <Button size="sm" variant="outline" onClick={shareTrip} className="rounded-full text-xs gap-1 h-7">
                  <Share2 className="w-3 h-3" /> Share
                </Button>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Content */}
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {/* Chat messages with enhanced animations */}
            <AnimatePresence mode="popLayout">
              {chatMessages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 15, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  layout
                  className={cn("flex gap-2", msg.role === "user" ? "flex-row-reverse" : "")}
                >
                  {msg.role === "assistant" && (
                    <motion.div
                      className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 mt-0.5"
                      whileHover={{ rotate: 15, scale: 1.1 }}
                    >
                      <img src={logo} alt="Aero" className="w-4 h-4 rounded-full" />
                    </motion.div>
                  )}
                  <motion.div
                    className={cn(
                      "rounded-2xl px-3 py-2 text-sm leading-relaxed max-w-[85%]",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-md"
                        : "bg-muted/60 text-foreground rounded-tl-md border border-border/50"
                    )}
                    whileHover={{ scale: 1.01 }}
                  >
                    {msg.text}
                  </motion.div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Step: Idle — Quick destinations */}
            <AnimatePresence mode="wait">
              {step === "idle" && (
                <motion.div
                  key="idle"
                  variants={stagger}
                  initial="initial"
                  animate="animate"
                  exit={{ opacity: 0, y: -20, transition: { duration: 0.2 } }}
                  className="space-y-2"
                >
                  <motion.p variants={fadeUp} className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Quick Destinations
                  </motion.p>
                  {QUICK_DESTINATIONS.map((dest, i) => (
                    <motion.button
                      key={dest.name}
                      variants={fadeUp}
                      whileHover={{ scale: 1.02, x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setDestination(dest.name, dest.lat, dest.lng, dest.address)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-background/60 hover:bg-muted/60 hover:border-primary/30 transition-colors text-left group"
                    >
                      <motion.div
                        className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-lg"
                        whileHover={{ rotate: [0, -10, 10, 0] }}
                        transition={{ duration: 0.4 }}
                      >
                        {dest.emoji}
                      </motion.div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{dest.name}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{dest.address}</p>
                      </div>
                      <motion.div
                        initial={{ x: -5, opacity: 0 }}
                        whileHover={{ x: 0, opacity: 1 }}
                      >
                        <ChevronRight className="w-4 h-4 text-primary" />
                      </motion.div>
                    </motion.button>
                  ))}
                </motion.div>
              )}

              {/* Step: Destination — mood + ride type */}
              {step === "destination" && (
                <motion.div
                  key="destination"
                  variants={stagger}
                  initial="initial"
                  animate="animate"
                  exit={{ opacity: 0, y: -20, transition: { duration: 0.2 } }}
                  className="space-y-4"
                >
                  {/* Mood selector */}
                  <motion.div variants={fadeUp}>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">How are you feeling?</p>
                    <div className="flex flex-wrap gap-2">
                      {MOODS.map((m) => (
                        <motion.button
                          key={m.id}
                          whileHover={{ scale: 1.08, y: -2 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setMood(m.id)}
                          className={cn(
                            "px-3 py-2 rounded-xl text-xs font-medium border transition-all relative overflow-hidden",
                            mood === m.id
                              ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                              : "bg-background border-border hover:border-primary/50"
                          )}
                        >
                          {mood === m.id && (
                            <motion.div
                              className={`absolute inset-0 bg-gradient-to-r ${m.bg} opacity-30`}
                              layoutId="mood-bg"
                              transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            />
                          )}
                          <span className="relative z-10">{m.emoji} {m.label}</span>
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>

                  {/* Ride type */}
                  <motion.div variants={fadeUp}>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Ride type</p>
                    <div className="space-y-2">
                      {RIDE_TYPES.map((rt) => (
                        <motion.button
                          key={rt.id}
                          whileHover={{ scale: 1.02, x: 4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setRideType(rt.id)}
                          className={cn(
                            "w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left relative overflow-hidden",
                            rideType === rt.id ? "bg-primary/10 border-primary/50 shadow-md" : "bg-background/60 border-border/50 hover:border-primary/30"
                          )}
                        >
                          {rideType === rt.id && (
                            <motion.div
                              className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent"
                              layoutId="ride-type-bg"
                              transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            />
                          )}
                          <motion.div
                            className={cn("w-9 h-9 rounded-xl flex items-center justify-center relative z-10", rideType === rt.id ? "bg-primary/20" : "bg-muted")}
                            animate={rideType === rt.id ? { rotate: [0, 5, -5, 0] } : {}}
                            transition={{ duration: 0.5 }}
                          >
                            <rt.icon className={cn("w-4 h-4", rideType === rt.id ? "text-primary" : "text-muted-foreground")} />
                          </motion.div>
                          <div className="relative z-10">
                            <p className="text-sm font-semibold">{rt.label}</p>
                            <p className="text-[11px] text-muted-foreground">{rt.desc}</p>
                          </div>
                          {rideType === rt.id && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="ml-auto relative z-10"
                            >
                              <Check className="w-4 h-4 text-primary" />
                            </motion.div>
                          )}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>

                  <motion.div variants={fadeUp}>
                    <Button
                      onClick={findDrivers}
                      disabled={isLoading}
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold text-sm relative overflow-hidden group"
                    >
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                        animate={{ x: ["-100%", "200%"] }}
                        transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
                      />
                      {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Navigation className="w-4 h-4 mr-2" />}
                      Find My Perfect Driver
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* Step: Finding drivers — animated search */}
              {step === "finding_drivers" && (
                <motion.div
                  key="finding"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center py-10"
                >
                  <div className="relative w-24 h-24 mb-6">
                    {/* Ripple rings */}
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="absolute inset-0 rounded-full border-2 border-primary/30"
                        animate={{ scale: [1, 2.5], opacity: [0.5, 0] }}
                        transition={{ repeat: Infinity, duration: 2, delay: i * 0.6, ease: "easeOut" }}
                      />
                    ))}
                    {/* Center car */}
                    <motion.div
                      className="absolute inset-4 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30"
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                    >
                      <Car className="w-8 h-8 text-primary-foreground" />
                    </motion.div>
                    {/* Orbiting dots */}
                    {[0, 1, 2, 3].map((i) => (
                      <motion.div
                        key={`dot-${i}`}
                        className="absolute w-2.5 h-2.5 rounded-full bg-primary/60"
                        style={{ top: "50%", left: "50%", marginTop: -5, marginLeft: -5 }}
                        animate={{
                          x: [0, Math.cos((i * Math.PI) / 2) * 40, 0],
                          y: [0, Math.sin((i * Math.PI) / 2) * 40, 0],
                          opacity: [0.3, 1, 0.3],
                        }}
                        transition={{ repeat: Infinity, duration: 2, delay: i * 0.5, ease: "easeInOut" }}
                      />
                    ))}
                  </div>
                  <motion.p
                    className="text-sm font-semibold"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  >
                    Matching your mood with drivers...
                  </motion.p>
                  <p className="text-xs text-muted-foreground mt-1">Finding someone who fits your vibe</p>
                </motion.div>
              )}

              {/* Step: Select driver */}
              {step === "select_driver" && (
                <motion.div
                  key="select"
                  variants={stagger}
                  initial="initial"
                  animate="animate"
                  exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  className="space-y-2"
                >
                  <motion.p variants={fadeUp} className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    {drivers.length} drivers matched • sorted by mood fit
                  </motion.p>
                  {drivers.map((driver, i) => (
                    <motion.div
                      key={driver.id}
                      variants={fadeUp}
                      whileHover={{ scale: 1.02, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <button
                        onClick={() => bookRide(driver)}
                        disabled={isLoading}
                        className="w-full p-3 rounded-xl border border-border/60 bg-background hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all text-left group relative overflow-hidden"
                      >
                        {i === 0 && (
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-r from-primary/5 via-accent/5 to-transparent"
                            animate={{ opacity: [0.3, 0.6, 0.3] }}
                            transition={{ repeat: Infinity, duration: 3 }}
                          />
                        )}
                        <div className="flex items-center gap-3 relative z-10">
                          <motion.div
                            className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold text-lg shrink-0"
                            whileHover={{ rotate: [0, -10, 10, 0] }}
                            transition={{ duration: 0.4 }}
                          >
                            {driver.full_name[0]}
                          </motion.div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-sm">{driver.full_name}</p>
                              {i === 0 && (
                                <motion.span
                                  className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-secondary/20 text-secondary"
                                  animate={{ scale: [1, 1.1, 1] }}
                                  transition={{ repeat: Infinity, duration: 2 }}
                                >
                                  TOP PICK ✨
                                </motion.span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">{driver.vehicle_color} {driver.vehicle_make} {driver.vehicle_model}</p>
                            <div className="flex items-center gap-3">
                              <span className="text-[11px] flex items-center gap-0.5"><Star className="w-3 h-3 text-secondary fill-secondary" />{driver.average_rating}</span>
                              <span className="text-[11px] text-muted-foreground">{driver.total_rides} rides</span>
                              <span className="text-[11px] text-muted-foreground">{driver.eta_minutes} min</span>
                              <span className="text-[11px] flex items-center gap-0.5"><ShieldCheck className="w-3 h-3 text-primary" />{(driver as any).safety_score?.toFixed(1) || "5.0"}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <motion.div
                              className={cn(
                                "text-xs font-bold px-2 py-1 rounded-lg",
                                driver.mood_score >= 80 ? "bg-green-500/10 text-green-600" :
                                driver.mood_score >= 60 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                              )}
                              animate={driver.mood_score >= 80 ? { scale: [1, 1.05, 1] } : {}}
                              transition={{ repeat: Infinity, duration: 2 }}
                            >
                              {driver.mood_score}%
                            </motion.div>
                            <p className="text-[9px] text-muted-foreground mt-0.5">mood match</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2 relative z-10">
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted">{driver.driving_style}</span>
                          {driver.music_preference?.slice(0, 2).map((m: string) => (
                            <span key={m} className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted">🎵 {m.replace(/_/g, " ")}</span>
                          ))}
                          {driver.accepts_pets && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted">🐾 pets ok</span>}
                          {driver.child_seat_available && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted">👶 child seat</span>}
                        </div>
                      </button>
                    </motion.div>
                  ))}
                  <motion.div variants={fadeUp}>
                    <Button variant="ghost" size="sm" onClick={() => setStep("destination")} className="w-full text-xs">← Change preferences</Button>
                  </motion.div>
                </motion.div>
              )}

              {/* Step: Completed */}
              {step === "completed" && selectedDriver && activeRide && (
                <motion.div
                  key="completed"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4 py-4"
                >
                  <div className="text-center">
                    <motion.div
                      className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-3 relative"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 200 }}
                    >
                      {/* Confetti-like particles */}
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <motion.div
                          key={i}
                          className="absolute w-2 h-2 rounded-full"
                          style={{ background: ["#f59e0b", "#10b981", "#8b5cf6", "#f43f5e", "#06b6d4", "#84cc16"][i] }}
                          initial={{ x: 0, y: 0, opacity: 1 }}
                          animate={{
                            x: Math.cos((i * Math.PI * 2) / 6) * 50,
                            y: Math.sin((i * Math.PI * 2) / 6) * 50,
                            opacity: 0,
                            scale: 0,
                          }}
                          transition={{ duration: 1, delay: 0.3 + i * 0.05, ease: "easeOut" }}
                        />
                      ))}
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2, type: "spring" }}
                      >
                        <Check className="w-10 h-10 text-green-500" />
                      </motion.div>
                    </motion.div>
                    <motion.h3
                      className="font-bold text-lg"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                    >
                      Ride Complete! 🎉
                    </motion.h3>
                    <motion.p
                      className="text-sm text-muted-foreground mt-1"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.6 }}
                    >
                      How was your ride with {selectedDriver.full_name}?
                    </motion.p>
                  </div>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 }}
                  >
                    <Button
                      onClick={() => setSafetyRatingOpen(true)}
                      className="w-full h-11 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold relative overflow-hidden"
                    >
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                        animate={{ x: ["-100%", "200%"] }}
                        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                      />
                      <Shield className="w-4 h-4 mr-2" /> Rate Safety & Experience
                    </Button>
                  </motion.div>
                  <Button
                    variant="ghost"
                    onClick={() => { setStep("idle"); setActiveRide(null); setSelectedDriver(null); }}
                    className="w-full text-xs"
                  >
                    Skip for now
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </ScrollArea>

        {/* Driver Chat Panel */}
        {activeRide && selectedDriver && (
          <RideChatPanel rideId={activeRide.id} driverName={selectedDriver.full_name} isOpen={driverChatOpen} onClose={() => setDriverChatOpen(false)} />
        )}

        {/* Safety Rating Form */}
        {activeRide && selectedDriver && (
          <SafetyRatingForm
            driverId={selectedDriver.id} rideId={activeRide.id} driverName={selectedDriver.full_name}
            isOpen={safetyRatingOpen} onClose={() => { setSafetyRatingOpen(false); setStep("idle"); setActiveRide(null); setSelectedDriver(null); }}
          />
        )}

        {/* Chat input */}
        <motion.div
          className="p-3 border-t border-border/50 bg-background/80"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-center gap-2">
            <Input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && chatInput.trim()) {
                  setChatMessages(prev => [...prev, { role: "user", text: chatInput }]);
                  const lower = chatInput.toLowerCase();
                  setChatInput("");
                  if (lower.includes("airport")) setDestination("Bandaranaike Airport", 7.1808, 79.8842, "Katunayake, Sri Lanka");
                  else if (lower.includes("beach")) setDestination("Galle Face Beach", 6.9220, 79.8440, "Galle Face, Colombo");
                  else if (lower.includes("cancel")) cancelRide();
                  else setChatMessages(prev => [...prev, { role: "assistant", text: "I understand! Try picking a destination or tell me where you'd like to go! 🗺️" }]);
                }
              }}
              placeholder="Tell Aero where you want to go..."
              className="flex-1 rounded-xl text-sm"
            />
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              <Button size="icon" className="rounded-xl h-10 w-10 bg-gradient-to-r from-primary to-accent">
                <Send className="w-4 h-4" />
              </Button>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default RidesPage;
