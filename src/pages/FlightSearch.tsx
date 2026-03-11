import { useState, useRef, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import FlightSearchHeader from "@/components/flights/FlightSearchHeader";
import FlightSearchForm from "@/components/flights/FlightSearchForm";
import FlightLoadingAnimation from "@/components/flights/FlightLoadingAnimation";
import FlightResultsSummary from "@/components/flights/FlightResultsSummary";
import FlightCard from "@/components/flights/FlightCard";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Airport { code: string; name: string; city: string; lat: number; lng: number; }
interface StopCity { city: string; code: string; lat: number; lng: number; layover?: string; }
interface Flight {
  id: string; airline: string; airline_logo?: string; flight_number: string;
  departure_time: string; arrival_time: string; duration: string;
  stops: number; stop_cities?: StopCity[]; price: number; currency: string;
  cabin_class: string; baggage?: string; tags?: string[]; co2_kg?: number;
  aircraft_type?: string; wifi?: boolean; meal?: boolean; legroom?: string;
  on_time_percentage?: number;
}
interface FlightResults {
  summary: string; origin_airport: Airport; destination_airport: Airport;
  flights: Flight[]; trade_off_summary: string;
  best_value?: string; fastest?: string; cheapest?: string; price_trend?: string;
}

export default function FlightSearch() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<FlightResults | null>(null);
  const [selectedFlight, setSelectedFlight] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const { toast } = useToast();

  const handleSearch = async (params: { origin: string; destination: string; date: string; passengers: number; cabinClass: string; budget: string; sortBy: string }) => {
    if (!params.origin.trim() || !params.destination.trim()) {
      toast({ title: "Enter origin and destination", variant: "destructive" });
      return;
    }
    setLoading(true);
    setResults(null);
    setSelectedFlight(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-flight-search", { body: params });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResults(data);
    } catch (e: any) {
      toast({ title: "Search failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Map rendering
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
        center: [(results.origin_airport.lng + results.destination_airport.lng) / 2, (results.origin_airport.lat + results.destination_airport.lat) / 2],
        zoom: 2,
        pitch: 20,
      });
      mapInstanceRef.current = map;

      map.on("load", () => {
        new mapboxgl.Marker({ color: "#0d7377" })
          .setLngLat([results.origin_airport.lng, results.origin_airport.lat])
          .setPopup(new mapboxgl.Popup().setHTML(`<strong>${results.origin_airport.code}</strong><br/>${results.origin_airport.city}`))
          .addTo(map);
        new mapboxgl.Marker({ color: "#e8702a" })
          .setLngLat([results.destination_airport.lng, results.destination_airport.lat])
          .setPopup(new mapboxgl.Popup().setHTML(`<strong>${results.destination_airport.code}</strong><br/>${results.destination_airport.city}`))
          .addTo(map);

        const flight = selectedFlight ? results.flights.find(f => f.id === selectedFlight) : results.flights[0];
        const coords: [number, number][] = [[results.origin_airport.lng, results.origin_airport.lat]];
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

        const arcCoords = generateArc(coords);
        map.addSource("route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: arcCoords } } });
        map.addLayer({ id: "route-glow", type: "line", source: "route", paint: { "line-color": "#0d7377", "line-width": 8, "line-opacity": 0.15, "line-blur": 8 } });
        map.addLayer({ id: "route-line", type: "line", source: "route", paint: { "line-color": "#0d7377", "line-width": 2.5, "line-dasharray": [2, 1] } });

        const bounds = new mapboxgl.LngLatBounds();
        coords.forEach(c => bounds.extend(c));
        map.fitBounds(bounds, { padding: 60 });
      });
    });
    return () => { mapInstanceRef.current?.remove(); mapInstanceRef.current = null; };
  }, [results, selectedFlight]);

  const cheapestPrice = results ? Math.min(...results.flights.map(f => f.price)) : undefined;
  const fastestFlight = results ? results.flights.reduce((a, b) => (a.duration < b.duration ? a : b)) : undefined;

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-24 pb-16 px-6">
          <div className="max-w-6xl mx-auto">
            <FlightSearchHeader />
            <FlightSearchForm onSearch={handleSearch} loading={loading} />

            {loading && <FlightLoadingAnimation />}

            <AnimatePresence>
              {results && (
                <div className="space-y-6">
                  <div ref={mapRef} className="w-full h-72 md:h-96 rounded-2xl overflow-hidden border border-border/50 shadow-lg" />

                  <FlightResultsSummary
                    summary={results.summary}
                    tradeOffSummary={results.trade_off_summary}
                    flightCount={results.flights.length}
                    cheapestPrice={cheapestPrice}
                    fastestDuration={fastestFlight?.duration}
                  />

                  {results.price_trend && (
                    <p className="text-xs text-muted-foreground italic px-1">💡 {results.price_trend}</p>
                  )}

                  <div className="space-y-3">
                    {results.flights.map((flight, i) => (
                      <FlightCard
                        key={flight.id}
                        flight={flight}
                        index={i}
                        isSelected={selectedFlight === flight.id}
                        onSelect={setSelectedFlight}
                        originCode={results.origin_airport.code}
                        destCode={results.destination_airport.code}
                        bestValue={results.best_value}
                        fastest={results.fastest}
                        cheapest={results.cheapest}
                      />
                    ))}
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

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
      const arc = Math.sin(Math.PI * t) * Math.abs(lat2 - lat1) * 0.3;
      result.push([lng, lat + arc]);
    }
  }
  return result;
}
