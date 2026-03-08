import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plane, Search, Loader2, Clock, Luggage, Leaf, ArrowRight, Trophy, Zap, DollarSign, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Airport {
  code: string; name: string; city: string; lat: number; lng: number;
}
interface StopCity {
  city: string; code: string; lat: number; lng: number; layover?: string;
}
interface Flight {
  id: string; airline: string; airline_logo?: string; flight_number: string;
  departure_time: string; arrival_time: string; duration: string;
  stops: number; stop_cities?: StopCity[]; price: number; currency: string;
  cabin_class: string; baggage?: string; tags?: string[]; co2_kg?: number;
}
interface FlightResults {
  summary: string; origin_airport: Airport; destination_airport: Airport;
  flights: Flight[]; trade_off_summary: string;
  best_value?: string; fastest?: string; cheapest?: string;
}

export default function FlightSearch() {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<FlightResults | null>(null);
  const [selectedFlight, setSelectedFlight] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const { toast } = useToast();

  const handleSearch = async () => {
    if (!origin.trim() || !destination.trim()) {
      toast({ title: "Enter origin and destination", variant: "destructive" });
      return;
    }
    setLoading(true);
    setResults(null);
    setSelectedFlight(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-flight-search", {
        body: { origin, destination, date },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResults(data);
    } catch (e: any) {
      toast({ title: "Search failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Initialize map when results arrive
  useEffect(() => {
    if (!results || !mapRef.current) return;
    const token = import.meta.env.VITE_MAPBOX_TOKEN;
    if (!token) return;

    import("mapbox-gl").then(({ default: mapboxgl }) => {
      if (mapInstanceRef.current) mapInstanceRef.current.remove();
      
      mapboxgl.accessToken = token;
      const map = new mapboxgl.Map({
        container: mapRef.current!,
        style: "mapbox://styles/mapbox/dark-v11",
        center: [
          (results.origin_airport.lng + results.destination_airport.lng) / 2,
          (results.origin_airport.lat + results.destination_airport.lat) / 2,
        ],
        zoom: 2,
      });
      mapInstanceRef.current = map;

      map.on("load", () => {
        // Origin marker
        new mapboxgl.Marker({ color: "#0d7377" })
          .setLngLat([results.origin_airport.lng, results.origin_airport.lat])
          .setPopup(new mapboxgl.Popup().setHTML(`<strong>${results.origin_airport.code}</strong><br/>${results.origin_airport.city}`))
          .addTo(map);

        // Destination marker
        new mapboxgl.Marker({ color: "#e8702a" })
          .setLngLat([results.destination_airport.lng, results.destination_airport.lat])
          .setPopup(new mapboxgl.Popup().setHTML(`<strong>${results.destination_airport.code}</strong><br/>${results.destination_airport.city}`))
          .addTo(map);

        // Draw route arc
        const coords: [number, number][] = [
          [results.origin_airport.lng, results.origin_airport.lat],
        ];

        // Add stop cities for selected flight
        const flight = selectedFlight
          ? results.flights.find(f => f.id === selectedFlight)
          : results.flights[0];
        
        if (flight?.stop_cities) {
          flight.stop_cities.forEach(sc => {
            coords.push([sc.lng, sc.lat]);
            new mapboxgl.Marker({ color: "#f59e0b", scale: 0.7 })
              .setLngLat([sc.lng, sc.lat])
              .setPopup(new mapboxgl.Popup().setHTML(`<strong>${sc.code}</strong><br/>${sc.city}<br/>Layover: ${sc.layover || "N/A"}`))
              .addTo(map);
          });
        }

        coords.push([results.destination_airport.lng, results.destination_airport.lat]);

        // Create curved line
        const arcCoords = generateArc(coords);

        map.addSource("route", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: arcCoords } },
        });
        map.addLayer({
          id: "route-line",
          type: "line",
          source: "route",
          paint: { "line-color": "#0d7377", "line-width": 3, "line-dasharray": [2, 1] },
        });

        // Fit bounds
        const bounds = new mapboxgl.LngLatBounds();
        coords.forEach(c => bounds.extend(c));
        map.fitBounds(bounds, { padding: 60 });
      });
    });

    return () => { mapInstanceRef.current?.remove(); mapInstanceRef.current = null; };
  }, [results, selectedFlight]);

  const getTagIcon = (tag: string) => {
    if (tag.toLowerCase().includes("best value")) return <Trophy className="w-3 h-3" />;
    if (tag.toLowerCase().includes("fastest")) return <Zap className="w-3 h-3" />;
    if (tag.toLowerCase().includes("cheapest")) return <DollarSign className="w-3 h-3" />;
    return null;
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-24 pb-16 px-6">
          <div className="max-w-6xl mx-auto">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
                <Plane className="w-4 h-4" />
                <span className="text-sm font-medium">AI Flight Search</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
                Find your perfect <span className="text-primary">flight</span>
              </h1>
              <p className="text-muted-foreground text-lg">AI compares stops, prices, and comfort — so you don't have to.</p>
            </motion.div>

            {/* Search form */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card className="mb-8">
                <CardContent className="p-6">
                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">From</label>
                      <Input value={origin} onChange={e => setOrigin(e.target.value)} placeholder="New York" className="rounded-xl" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">To</label>
                      <Input value={destination} onChange={e => setDestination(e.target.value)} placeholder="Tokyo" className="rounded-xl" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Date</label>
                      <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="rounded-xl" />
                    </div>
                    <div className="flex items-end">
                      <Button onClick={handleSearch} disabled={loading} className="w-full h-10 rounded-xl gap-2">
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                        Search Flights
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center gap-4 py-16">
                <motion.div animate={{ y: [0, -10, 0], rotate: [0, 5, -5, 0] }} transition={{ repeat: Infinity, duration: 2 }}>
                  <Plane className="w-12 h-12 text-primary" />
                </motion.div>
                <p className="text-muted-foreground">Searching flights...</p>
              </div>
            )}

            {/* Results */}
            <AnimatePresence>
              {results && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  {/* Map */}
                  <div ref={mapRef} className="w-full h-72 md:h-96 rounded-xl overflow-hidden border border-border" />

                  {/* Trade-off summary */}
                  <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="p-4">
                      <p className="text-sm font-medium text-primary mb-1">✈️ Route Summary</p>
                      <p className="text-sm text-muted-foreground">{results.summary}</p>
                      <p className="text-sm text-foreground mt-2">{results.trade_off_summary}</p>
                    </CardContent>
                  </Card>

                  {/* Flight cards */}
                  <div className="space-y-3">
                    {results.flights.map((flight, i) => (
                      <motion.div key={flight.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                        <Card
                          className={`cursor-pointer transition-all hover:shadow-md ${selectedFlight === flight.id ? "ring-2 ring-primary border-primary" : "hover:border-primary/30"}`}
                          onClick={() => setSelectedFlight(flight.id)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between flex-wrap gap-4">
                              {/* Airline + times */}
                              <div className="flex items-center gap-6">
                                <div className="text-center min-w-[80px]">
                                  <p className="font-bold text-sm">{flight.airline}</p>
                                  <p className="text-xs text-muted-foreground">{flight.flight_number}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="text-right">
                                    <p className="font-semibold">{flight.departure_time}</p>
                                    <p className="text-xs text-muted-foreground">{results.origin_airport.code}</p>
                                  </div>
                                  <div className="flex flex-col items-center min-w-[100px]">
                                    <p className="text-xs text-muted-foreground">{flight.duration}</p>
                                    <div className="w-full h-px bg-border relative my-1">
                                      <Plane className="w-3 h-3 text-primary absolute -top-1.5 right-0" />
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                      {flight.stops === 0 ? "Direct" : `${flight.stops} stop${flight.stops > 1 ? "s" : ""}`}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="font-semibold">{flight.arrival_time}</p>
                                    <p className="text-xs text-muted-foreground">{results.destination_airport.code}</p>
                                  </div>
                                </div>
                              </div>

                              {/* Price + tags */}
                              <div className="text-right">
                                <p className="text-2xl font-bold text-primary">${flight.price}</p>
                                <p className="text-xs text-muted-foreground">{flight.cabin_class}</p>
                                <div className="flex gap-1 mt-1 justify-end flex-wrap">
                                  {flight.tags?.map((tag, j) => (
                                    <Badge key={j} variant="secondary" className="text-xs gap-1">
                                      {getTagIcon(tag)}{tag}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Expanded info */}
                            {selectedFlight === flight.id && (
                              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="mt-4 pt-4 border-t border-border">
                                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                  {flight.baggage && <span className="flex items-center gap-1"><Luggage className="w-4 h-4" />{flight.baggage}</span>}
                                  {flight.co2_kg && <span className="flex items-center gap-1"><Leaf className="w-4 h-4 text-green-500" />{flight.co2_kg}kg CO₂</span>}
                                  {flight.stop_cities?.map((sc, k) => (
                                    <span key={k} className="flex items-center gap-1">
                                      <MapPin className="w-4 h-4" />{sc.city} ({sc.code}) — {sc.layover || "N/A"}
                                    </span>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

// Utility: generate curved arc between waypoints
function generateArc(coords: [number, number][]): [number, number][] {
  if (coords.length < 2) return coords;
  const result: [number, number][] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const [lng1, lat1] = coords[i];
    const [lng2, lat2] = coords[i + 1];
    const steps = 50;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const lat = lat1 + (lat2 - lat1) * t;
      const lng = lng1 + (lng2 - lng1) * t;
      // Add arc height
      const arc = Math.sin(Math.PI * t) * Math.abs(lat2 - lat1) * 0.3;
      result.push([lng, lat + arc]);
    }
  }
  return result;
}
