import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Plane, Search, MapPin, Clock, Navigation, Gauge, ArrowUpRight, Loader2, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface FlightState {
  icao24: string;
  callsign: string;
  origin_country: string;
  longitude: number | null;
  latitude: number | null;
  baro_altitude: number | null;
  velocity: number | null; // m/s
  true_track: number | null; // degrees
  on_ground: boolean;
  vertical_rate: number | null;
}

const MAPBOX_STYLE = "mapbox://styles/mapbox/dark-v11";

export default function FlightTracker() {
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [flights, setFlights] = useState<FlightState[]>([]);
  const [selected, setSelected] = useState<FlightState | null>(null);
  const [mapboxToken, setMapboxToken] = useState<string>("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<any[]>([]);
  const { toast } = useToast();

  // Fetch mapbox token
  useEffect(() => {
    (async () => {
      const { data } = await supabase.functions.invoke("get-weather", { body: { _config: "mapbox" } }).catch(() => ({ data: null }));
      // Fallback: try direct env-based public token via edge or skip map
      if (data?.mapboxToken) setMapboxToken(data.mapboxToken);
    })();
  }, []);

  const fetchFlights = async (query?: string) => {
    setLoading(true);
    try {
      // OpenSky Network public API - no auth required
      const url = "https://opensky-network.org/api/states/all";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch live flights");
      const json = await res.json();
      const states: any[] = json.states || [];
      let parsed: FlightState[] = states.slice(0, 500).map((s) => ({
        icao24: s[0],
        callsign: (s[1] || "").trim(),
        origin_country: s[2],
        longitude: s[5],
        latitude: s[6],
        baro_altitude: s[7],
        on_ground: s[8],
        velocity: s[9],
        true_track: s[10],
        vertical_rate: s[11],
      })).filter(f => f.latitude && f.longitude);

      if (query) {
        const q = query.toUpperCase().trim();
        parsed = parsed.filter(f =>
          f.callsign.includes(q) ||
          f.icao24.toUpperCase().includes(q) ||
          f.origin_country.toUpperCase().includes(q)
        );
      }
      setFlights(parsed.slice(0, 100));
      if (parsed.length === 0 && query) {
        toast({ title: "No flights found", description: `No live flights match "${query}"` });
      }
    } catch (e: any) {
      toast({ title: "Tracking error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlights();
  }, []);

  // Auto-refresh every 30s
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => fetchFlights(search), 30000);
    return () => clearInterval(id);
  }, [autoRefresh, search]);

  // Initialize map when token arrives
  useEffect(() => {
    if (!mapboxToken || !mapContainer.current || map.current) return;
    (async () => {
      const mapboxgl = (await import("mapbox-gl")).default;
      await import("mapbox-gl/dist/mapbox-gl.css");
      mapboxgl.accessToken = mapboxToken;
      map.current = new mapboxgl.Map({
        container: mapContainer.current!,
        style: MAPBOX_STYLE,
        center: [0, 20],
        zoom: 1.8,
        projection: "globe" as any,
      });
      map.current.on("style.load", () => {
        map.current.setFog({ color: "rgb(20, 30, 40)", "horizon-blend": 0.2 });
      });
    })();
  }, [mapboxToken]);

  // Update markers
  useEffect(() => {
    if (!map.current) return;
    (async () => {
      const mapboxgl = (await import("mapbox-gl")).default;
      markers.current.forEach(m => m.remove());
      markers.current = [];
      flights.forEach((f) => {
        if (!f.latitude || !f.longitude) return;
        const el = document.createElement("div");
        el.className = "cursor-pointer";
        el.style.cssText = `width:24px;height:24px;display:flex;align-items:center;justify-content:center;transform:rotate(${f.true_track || 0}deg);color:hsl(var(--primary));filter:drop-shadow(0 0 4px hsl(var(--primary)));`;
        el.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>`;
        el.onclick = () => {
          setSelected(f);
          map.current.flyTo({ center: [f.longitude!, f.latitude!], zoom: 6, duration: 1500 });
        };
        const marker = new mapboxgl.Marker(el).setLngLat([f.longitude, f.latitude]).addTo(map.current);
        markers.current.push(marker);
      });
    })();
  }, [flights]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFlights(search);
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Plane className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Live Flight Tracker</h1>
            <p className="text-sm text-muted-foreground">Real-time global aircraft positions powered by OpenSky Network</p>
          </div>
        </div>
      </motion.div>

      {/* Search */}
      <Card className="p-4 mb-4">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by callsign (e.g. UAL123), ICAO24, or country"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
            Track
          </Button>
          <Button type="button" variant="outline" onClick={() => fetchFlights(search)} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button type="button" variant={autoRefresh ? "default" : "outline"} onClick={() => setAutoRefresh(!autoRefresh)}>
            Auto-refresh {autoRefresh ? "ON" : "OFF"}
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Map */}
        <Card className="lg:col-span-2 overflow-hidden h-[500px] lg:h-[600px] relative">
          {mapboxToken ? (
            <div ref={mapContainer} className="w-full h-full" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted/30">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Loading map…</p>
              </div>
            </div>
          )}
          <div className="absolute top-3 left-3 bg-background/80 backdrop-blur px-3 py-1.5 rounded-full text-xs font-medium border">
            {flights.length} live flights
          </div>
        </Card>

        {/* Flight list / details */}
        <Card className="p-4 h-[500px] lg:h-[600px] overflow-y-auto">
          {selected ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-bold">{selected.callsign || "Unknown"}</h3>
                  <p className="text-xs text-muted-foreground">{selected.icao24.toUpperCase()}</p>
                </div>
                <Badge variant={selected.on_ground ? "secondary" : "default"}>
                  {selected.on_ground ? "On Ground" : "In Flight"}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Stat icon={MapPin} label="Country" value={selected.origin_country} />
                <Stat icon={Gauge} label="Altitude" value={selected.baro_altitude ? `${Math.round(selected.baro_altitude)} m` : "—"} />
                <Stat icon={Navigation} label="Heading" value={selected.true_track ? `${Math.round(selected.true_track)}°` : "—"} />
                <Stat icon={ArrowUpRight} label="Speed" value={selected.velocity ? `${Math.round(selected.velocity * 3.6)} km/h` : "—"} />
                <Stat icon={Clock} label="Vertical" value={selected.vertical_rate ? `${selected.vertical_rate.toFixed(1)} m/s` : "Level"} />
                <Stat icon={MapPin} label="Position" value={`${selected.latitude?.toFixed(2)}, ${selected.longitude?.toFixed(2)}`} />
              </div>
              <Button variant="outline" className="w-full" onClick={() => setSelected(null)}>
                Back to list
              </Button>
            </motion.div>
          ) : (
            <div className="space-y-2">
              <h3 className="font-semibold text-sm mb-3">Active Flights ({flights.length})</h3>
              {flights.length === 0 && !loading && (
                <p className="text-sm text-muted-foreground text-center py-8">No flights to display.</p>
              )}
              {flights.map((f) => (
                <motion.button
                  key={f.icao24}
                  whileHover={{ x: 2 }}
                  onClick={() => {
                    setSelected(f);
                    if (map.current && f.latitude && f.longitude) {
                      map.current.flyTo({ center: [f.longitude, f.latitude], zoom: 6, duration: 1500 });
                    }
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors text-left border"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                      <Plane className="w-4 h-4 text-primary" style={{ transform: `rotate(${f.true_track || 0}deg)` }} />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{f.callsign || "—"}</p>
                      <p className="text-xs text-muted-foreground">{f.origin_country}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium">{f.baro_altitude ? `${Math.round(f.baro_altitude)} m` : "—"}</p>
                    <p className="text-xs text-muted-foreground">{f.velocity ? `${Math.round(f.velocity * 3.6)} km/h` : "—"}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

const Stat = ({ icon: Icon, label, value }: { icon: any; label: string; value: string }) => (
  <div className="p-3 rounded-lg bg-muted/30 border">
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
      <Icon className="w-3 h-3" />
      {label}
    </div>
    <p className="text-sm font-semibold truncate">{value}</p>
  </div>
);
