import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin, Navigation, Car, Clock, Star, Music, MessageSquare,
  Phone, Shield, Mic, MicOff, Send, ChevronRight, X, Loader2,
  Volume2, Route, Zap, Battery, Coffee, ArrowRight, Check,
  User, ChevronDown, Heart, AlertTriangle, ShieldCheck,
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
import { DriverSafetyBadge, SafetyRatingForm } from "@/components/rides/DriverSafetyRating";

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
  { id: "standard", label: "Standard", icon: Car, desc: "Affordable everyday ride" },
  { id: "comfort", label: "Comfort", icon: Heart, desc: "Spacious & smooth" },
  { id: "quiet", label: "Quiet", icon: Volume2, desc: "Calm, peaceful ride" },
  { id: "scenic", label: "Scenic", icon: Route, desc: "Beautiful route" },
  { id: "premium", label: "Premium", icon: Star, desc: "Luxury experience" },
];

const MOODS = [
  { id: "relaxed", label: "Relaxed", emoji: "😌" },
  { id: "tired", label: "Tired", emoji: "😴" },
  { id: "energetic", label: "Energetic", emoji: "⚡" },
  { id: "stressed", label: "Stressed", emoji: "😤" },
  { id: "happy", label: "Happy", emoji: "😊" },
];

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
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  // Initialize Mapbox
  useEffect(() => {
    const initMap = async () => {
      const mapboxgl = (await import("mapbox-gl")).default;
      await import("mapbox-gl/dist/mapbox-gl.css");

      const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || "pk.demo";
      // Try to get token from secrets
      try {
        const { data } = await supabase.functions.invoke("get-weather", { body: { action: "get_mapbox_token" } });
        if (data?.token) mapboxgl.accessToken = data.token;
        else mapboxgl.accessToken = token;
      } catch {
        mapboxgl.accessToken = token;
      }

      if (!mapRef.current || mapInstanceRef.current) return;

      const map = new mapboxgl.Map({
        container: mapRef.current,
        style: "mapbox://styles/mapbox/dark-v11",
        center: [79.8612, 6.9271],
        zoom: 13,
        pitch: 45,
        bearing: -17.6,
      });

      map.on("load", () => {
        map.addSource("route", { type: "geojson", data: { type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} } });
        map.addLayer({
          id: "route-line",
          type: "line",
          source: "route",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#00897B", "line-width": 4, "line-opacity": 0.8 },
        });
        // 3D buildings
        const layers = map.getStyle()?.layers;
        const labelLayerId = layers?.find((l: any) => l.type === "symbol" && l.layout?.["text-field"])?.id;
        map.addLayer({
          id: "3d-buildings",
          source: "composite",
          "source-layer": "building",
          filter: ["==", "extrude", "true"],
          type: "fill-extrusion",
          minzoom: 13,
          paint: {
            "fill-extrusion-color": "#1a1a2e",
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-base": ["get", "min_height"],
            "fill-extrusion-opacity": 0.6,
          },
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
      const { data } = await supabase.functions.invoke("ride-service", {
        body: { action: "get_active_ride", userId: user.id },
      });
      if (data?.ride) {
        setActiveRide(data.ride);
        setStep("active");
      }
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
        if (payload.new.status === "completed") {
          setStep("completed");
          toast.success("Ride completed! 🎉");
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activeRide?.id]);

  // Realtime driver location tracking
  useEffect(() => {
    if (!activeRide?.driver_id) return;
    const channel = supabase
      .channel(`driver-track-${activeRide.driver_id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ride_location_updates", filter: `ride_id=eq.${activeRide.id}` }, (payload) => {
        const { latitude, longitude, heading } = payload.new;
        updateDriverMarker(latitude, longitude, heading);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activeRide?.id, activeRide?.driver_id]);

  const updateDriverMarker = (lat: number, lng: number, heading?: number) => {
    if (!mapInstanceRef.current) return;
    const mapboxgl = (window as any).mapboxgl;
    // Remove old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    const el = document.createElement("div");
    el.className = "driver-marker";
    el.innerHTML = `<div style="width:40px;height:40px;background:linear-gradient(135deg,#00897B,#FF6D00);border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 4px 12px rgba(0,0,0,0.3);transform:rotate(${heading || 0}deg)"><span style="font-size:20px">🚗</span></div>`;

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
        body: {
          action: "find_drivers",
          pickupLat: pickup.lat,
          pickupLng: pickup.lng,
          mood,
          energyLevel: 5,
          rideType,
          musicPref: rideType === "quiet" ? "ambient" : undefined,
        },
      });

      if (error) throw error;
      setDrivers(data?.drivers || []);
      setStep("select_driver");

      if (data?.drivers?.length) {
        const top = data.drivers[0];
        setChatMessages(prev => [...prev, {
          role: "assistant",
          text: `Found ${data.drivers.length} drivers! My top pick is **${top.full_name}** — ${top.driving_style} driver, ${top.eta_minutes} min away, rated ${top.average_rating}⭐. ${top.bio?.slice(0, 80)}...`,
        }]);
      } else {
        setChatMessages(prev => [...prev, { role: "assistant", text: "No drivers available right now. Try again in a moment? 🙏" }]);
      }
    } catch (e) {
      toast.error("Couldn't find drivers");
      setStep("destination");
    } finally {
      setIsLoading(false);
    }
  };

  const bookRide = async (driver: Driver) => {
    if (!user) { toast.error("Please sign in first"); return; }
    setIsLoading(true);
    setSelectedDriver(driver);
    setChatMessages(prev => [...prev, { role: "assistant", text: `Booking your ride with ${driver.full_name}... 🚗✨` }]);

    try {
      const { data, error } = await supabase.functions.invoke("ride-service", {
        body: {
          action: "book_ride",
          userId: user.id,
          driverId: driver.id,
          pickup: { address: pickup.address || "Current Location", lat: pickup.lat, lng: pickup.lng, name: pickup.name },
          dropoff: { address: dropoff.address, lat: dropoff.lat, lng: dropoff.lng, name: dropoff.name },
          rideType,
          routePreference: mood === "tired" || mood === "stressed" ? "avoid_highways" : rideType === "scenic" ? "scenic" : "balanced",
          mood,
          energy: 5,
          conversationPref: mood === "tired" ? "quiet" : "friendly",
        },
      });

      if (error) throw error;
      setActiveRide({ ...data.booking, ride_drivers: driver });
      setStep("active");

      setChatMessages(prev => [...prev, {
        role: "assistant",
        text: `Ride booked! 🎉 ${driver.full_name} is on the way in their ${driver.vehicle_color} ${driver.vehicle_make} ${driver.vehicle_model}. ETA: ${driver.eta_minutes} min. Fare: ~$${data.estimatedFare}. Relax — I'll keep you updated!`,
      }]);

      toast.success("Ride booked!", { description: `${driver.full_name} is on the way!` });
    } catch (e) {
      toast.error("Failed to book ride");
      setStep("select_driver");
    } finally {
      setIsLoading(false);
    }
  };

  const cancelRide = async () => {
    if (!activeRide) return;
    try {
      await supabase.functions.invoke("ride-service", {
        body: { action: "update_status", rideId: activeRide.id, status: "cancelled" },
      });
      setActiveRide(null);
      setStep("idle");
      setChatMessages(prev => [...prev, { role: "assistant", text: "Ride cancelled. Let me know when you're ready for another one! 🤗" }]);
    } catch { toast.error("Failed to cancel"); }
  };

  // Simulate setting destination (in production would use Mapbox geocoding)
  const setDestination = (name: string, lat: number, lng: number, address: string) => {
    setDropoff({ address, lat, lng, name });
    setStep("destination");
    setChatMessages(prev => [...prev, { role: "assistant", text: `Great choice — ${name}! How are you feeling? This helps me match the perfect driver for you.` }]);

    // Draw route on map
    if (mapInstanceRef.current) {
      const source = mapInstanceRef.current.getSource("route");
      if (source) {
        source.setData({
          type: "Feature",
          geometry: { type: "LineString", coordinates: [[pickup.lng, pickup.lat], [lng, lat]] },
          properties: {},
        });
      }
      mapInstanceRef.current.fitBounds([[pickup.lng, pickup.lat], [lng, lat]], { padding: 80 });
    }
  };

  // Quick destinations (demo)
  const QUICK_DESTINATIONS = [
    { name: "Bandaranaike Airport", lat: 7.1808, lng: 79.8842, address: "Katunayake, Sri Lanka" },
    { name: "Galle Face Beach", lat: 6.9220, lng: 79.8440, address: "Galle Face, Colombo" },
    { name: "Mount Lavinia Beach", lat: 6.8365, lng: 79.8634, address: "Mount Lavinia, Sri Lanka" },
    { name: "Gangaramaya Temple", lat: 6.9167, lng: 79.8563, address: "61 Sri Jinarathana Road" },
  ];

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Map */}
      <div className="flex-1 relative">
        <div ref={mapRef} className="absolute inset-0" />

        {/* Top bar overlay */}
        <div className="absolute top-4 left-4 right-4 z-10">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-card/90 backdrop-blur-xl rounded-2xl border border-border/50 p-4 shadow-2xl"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
              <Input
                placeholder="Pickup location..."
                value={pickup.address || "Current Location"}
                onChange={(e) => setPickup(prev => ({ ...prev, address: e.target.value }))}
                className="border-none bg-transparent text-sm font-medium focus-visible:ring-0 p-0 h-auto"
              />
            </div>
            <div className="h-px bg-border/50 mx-3" />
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

        {/* Active ride status overlay */}
        {step === "active" && activeRide && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute bottom-4 left-4 right-4 z-10"
          >
            <div className="bg-card/95 backdrop-blur-xl rounded-2xl border border-border/50 p-4 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs font-bold text-primary uppercase tracking-wider">
                    {activeRide.status.replace(/_/g, " ")}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">{activeRide.booking_reference}</span>
              </div>
              {selectedDriver && (
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold text-lg">
                    {selectedDriver.full_name[0]}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{selectedDriver.full_name}</p>
                    <p className="text-xs text-muted-foreground">{selectedDriver.vehicle_color} {selectedDriver.vehicle_make} {selectedDriver.vehicle_model} • {selectedDriver.license_plate}</p>
                  </div>
                   <div className="flex gap-2">
                     <Button size="icon" variant="outline" onClick={() => setDriverChatOpen(true)} className="rounded-full h-10 w-10"><MessageSquare className="w-4 h-4" /></Button>
                     <Button size="icon" variant="outline" className="rounded-full h-10 w-10"><Phone className="w-4 h-4" /></Button>
                     <Button size="icon" variant="destructive" onClick={cancelRide} className="rounded-full h-10 w-10"><X className="w-4 h-4" /></Button>
                   </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-border/50">
                <div className="text-center">
                  <p className="text-lg font-bold text-foreground">{activeRide.estimated_duration_minutes}m</p>
                  <p className="text-[10px] text-muted-foreground">ETA</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-foreground">${activeRide.estimated_fare}</p>
                  <p className="text-[10px] text-muted-foreground">Est. Fare</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-foreground">{activeRide.ride_type}</p>
                  <p className="text-[10px] text-muted-foreground">Type</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Right Panel — Chat + Controls */}
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-[420px] border-l border-border bg-card/50 backdrop-blur-xl flex flex-col shrink-0 overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 border-b border-border/50 bg-gradient-to-r from-primary/5 via-accent/5 to-transparent">
          <div className="flex items-center gap-3">
            <motion.div
              className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20"
              animate={isLoading ? { scale: [1, 1.1, 1] } : {}}
              transition={isLoading ? { repeat: Infinity, duration: 0.8 } : {}}
            >
              <img src={logo} alt="Aero" className="w-7 h-7 rounded-full" />
            </motion.div>
            <div>
              <h3 className="font-display font-bold text-sm text-foreground">Aero Rides</h3>
              <p className="text-[11px] text-muted-foreground">Your mood-aware travel companion</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {/* Chat messages */}
            {chatMessages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn("flex gap-2", msg.role === "user" ? "flex-row-reverse" : "")}
              >
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 mt-0.5">
                    <img src={logo} alt="Aero" className="w-4 h-4 rounded-full" />
                  </div>
                )}
                <div className={cn(
                  "rounded-2xl px-3 py-2 text-sm leading-relaxed max-w-[85%]",
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-tr-md"
                    : "bg-muted/60 text-foreground rounded-tl-md border border-border/50"
                )}>
                  {msg.text}
                </div>
              </motion.div>
            ))}

            {/* Step: Idle — Quick destinations */}
            {step === "idle" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Quick Destinations</p>
                {QUICK_DESTINATIONS.map((dest) => (
                  <button
                    key={dest.name}
                    onClick={() => setDestination(dest.name, dest.lat, dest.lng, dest.address)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-background/60 hover:bg-muted/60 hover:border-primary/30 transition-all text-left group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <MapPin className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{dest.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{dest.address}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
              </motion.div>
            )}

            {/* Step: Destination set — mood + ride type selection */}
            {step === "destination" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                {/* Mood */}
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">How are you feeling?</p>
                  <div className="flex flex-wrap gap-2">
                    {MOODS.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setMood(m.id)}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                          mood === m.id ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:border-primary/50"
                        )}
                      >
                        {m.emoji} {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ride type */}
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Ride type</p>
                  <div className="space-y-2">
                    {RIDE_TYPES.map((rt) => (
                      <button
                        key={rt.id}
                        onClick={() => setRideType(rt.id)}
                        className={cn(
                          "w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left",
                          rideType === rt.id ? "bg-primary/10 border-primary/50" : "bg-background/60 border-border/50 hover:border-primary/30"
                        )}
                      >
                        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", rideType === rt.id ? "bg-primary/20" : "bg-muted")}>
                          <rt.icon className={cn("w-4 h-4", rideType === rt.id ? "text-primary" : "text-muted-foreground")} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{rt.label}</p>
                          <p className="text-[11px] text-muted-foreground">{rt.desc}</p>
                        </div>
                        {rideType === rt.id && <Check className="w-4 h-4 text-primary ml-auto" />}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={findDrivers}
                  disabled={isLoading}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold text-sm"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Navigation className="w-4 h-4 mr-2" />}
                  Find My Perfect Driver
                </Button>
              </motion.div>
            )}

            {/* Step: Finding drivers */}
            {step === "finding_drivers" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center py-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary mb-4"
                />
                <p className="text-sm font-medium">Matching your mood with drivers...</p>
                <p className="text-xs text-muted-foreground mt-1">Finding someone who fits your vibe</p>
              </motion.div>
            )}

            {/* Step: Select driver */}
            {step === "select_driver" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {drivers.length} drivers matched • sorted by mood fit
                </p>
                {drivers.map((driver, i) => (
                  <motion.div
                    key={driver.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <button
                      onClick={() => bookRide(driver)}
                      disabled={isLoading}
                      className="w-full p-3 rounded-xl border border-border/60 bg-background hover:border-primary/40 hover:shadow-md transition-all text-left group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold text-lg shrink-0">
                          {driver.full_name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm">{driver.full_name}</p>
                            {i === 0 && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-secondary/20 text-secondary">TOP PICK</span>}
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
                          <div className={cn(
                            "text-xs font-bold px-2 py-1 rounded-lg",
                            driver.mood_score >= 80 ? "bg-green-500/10 text-green-600" :
                            driver.mood_score >= 60 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          )}>
                            {driver.mood_score}%
                          </div>
                          <p className="text-[9px] text-muted-foreground mt-0.5">mood match</p>
                        </div>
                      </div>
                      {/* Driver personality tags */}
                      <div className="flex flex-wrap gap-1 mt-2">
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
                <Button variant="ghost" size="sm" onClick={() => setStep("destination")} className="w-full text-xs">
                  ← Change preferences
                </Button>
              </motion.div>
            )}

            {/* Step: Completed — show rating */}
            {step === "completed" && selectedDriver && activeRide && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 py-4">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-3">
                    <Check className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="font-bold text-lg">Ride Complete! 🎉</h3>
                  <p className="text-sm text-muted-foreground mt-1">How was your ride with {selectedDriver.full_name}?</p>
                </div>
                <Button
                  onClick={() => setSafetyRatingOpen(true)}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold"
                >
                  <Shield className="w-4 h-4 mr-2" /> Rate Safety & Experience
                </Button>
                <Button variant="ghost" onClick={() => { setStep("idle"); setActiveRide(null); setSelectedDriver(null); }} className="w-full text-xs">
                  Skip for now
                </Button>
              </motion.div>
            )}
          </div>
        </ScrollArea>

        {/* Driver Chat Panel overlay */}
        {activeRide && selectedDriver && (
          <RideChatPanel
            rideId={activeRide.id}
            driverName={selectedDriver.full_name}
            isOpen={driverChatOpen}
            onClose={() => setDriverChatOpen(false)}
          />
        )}

        {/* Safety Rating Form overlay */}
        {activeRide && selectedDriver && (
          <SafetyRatingForm
            driverId={selectedDriver.id}
            rideId={activeRide.id}
            driverName={selectedDriver.full_name}
            isOpen={safetyRatingOpen}
            onClose={() => { setSafetyRatingOpen(false); setStep("idle"); setActiveRide(null); setSelectedDriver(null); }}
          />
        )}

        {/* Chat input */}
        <div className="p-3 border-t border-border/50 bg-background/80">
          <div className="flex items-center gap-2">
            <Input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && chatInput.trim()) {
                  setChatMessages(prev => [...prev, { role: "user", text: chatInput }]);
                  setChatInput("");
                  // Simple NLP routing
                  const lower = chatInput.toLowerCase();
                  if (lower.includes("airport")) setDestination("Bandaranaike Airport", 7.1808, 79.8842, "Katunayake, Sri Lanka");
                  else if (lower.includes("beach")) setDestination("Galle Face Beach", 6.9220, 79.8440, "Galle Face, Colombo");
                  else if (lower.includes("cancel")) cancelRide();
                  else setChatMessages(prev => [...prev, { role: "assistant", text: "I understand! Let me help you with that. Try picking a destination from the suggestions, or tell me where you want to go! 🗺️" }]);
                }
              }}
              placeholder="Tell Aero where you want to go..."
              className="flex-1 rounded-xl text-sm"
            />
            <Button size="icon" className="rounded-xl h-10 w-10 bg-gradient-to-r from-primary to-accent">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default RidesPage;
