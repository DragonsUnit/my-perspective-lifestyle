import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  Sparkles, Navigation, Shield, Headphones, Layers, ZoomIn, ZoomOut,
  Locate, Maximize2, Minimize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMapAssistant } from "@/hooks/useMapbox";
import type { MapDiscovery, RouteOption, SafetyZone, TourStop } from "@/hooks/useMapbox";
import { MapDiscoveryPanel } from "@/components/map/MapDiscoveryPanel";
import { MapRoutePanel } from "@/components/map/MapRoutePanel";
import { MapSafetyPanel } from "@/components/map/MapSafetyPanel";
import { VoiceTourPanel } from "@/components/map/VoiceTourPanel";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type ActivePanel = "discover" | "route" | "safety" | "tour" | null;

const TravelMap = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Discovery state
  const [discoveries, setDiscoveries] = useState<MapDiscovery[]>([]);
  const [localTip, setLocalTip] = useState("");
  const [selectedDiscoveryId, setSelectedDiscoveryId] = useState<string | null>(null);

  // Route state
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  // Safety state
  const [safetyData, setSafetyData] = useState<any>(null);

  // Tour state
  const [tourData, setTourData] = useState<any>(null);
  const [activeTourStopId, setActiveTourStopId] = useState<string | null>(null);

  const { query, loading } = useMapAssistant();

  // Fetch mapbox token
  useEffect(() => {
    const fetchToken = async () => {
      try {
        const { data } = await supabase.functions.invoke("ai-map-assistant", {
          body: { action: "discover", location: "Paris" },
        });
        if (data?.mapboxToken) {
          setMapboxToken(data.mapboxToken);
        }
        if (data?.result) {
          setDiscoveries(data.result.discoveries || []);
          setLocalTip(data.result.localTip || "");
        }
      } catch (e) {
        console.error("Failed to init map:", e);
      }
    };
    fetchToken();
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mapboxToken || !mapContainer.current || map.current) return;

    mapboxgl.accessToken = mapboxToken;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [2.3522, 48.8566], // Paris
      zoom: 12,
      pitch: 45,
      bearing: -17.6,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), "bottom-right");

    map.current.on("load", () => {
      setMapLoaded(true);
      // Add 3D buildings
      const layers = map.current!.getStyle().layers;
      const labelLayer = layers?.find(
        (l) => l.type === "symbol" && (l.layout as any)?.["text-field"]
      );
      map.current!.addLayer(
        {
          id: "3d-buildings",
          source: "composite",
          "source-layer": "building",
          filter: ["==", "extrude", "true"],
          type: "fill-extrusion",
          minzoom: 15,
          paint: {
            "fill-extrusion-color": "#aaa",
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-base": ["get", "min_height"],
            "fill-extrusion-opacity": 0.6,
          },
        },
        labelLayer?.id
      );
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [mapboxToken]);

  // Clear markers helper
  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
  }, []);

  // Add markers for discoveries
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    clearMarkers();

    const typeColors: Record<string, string> = {
      attraction: "#3b82f6",
      restaurant: "#f97316",
      hidden_gem: "#a855f7",
      photo_spot: "#ec4899",
      event: "#eab308",
      business: "#10b981",
    };

    discoveries.forEach((d) => {
      const el = document.createElement("div");
      el.className = "map-marker";
      el.style.cssText = `
        width: 28px; height: 28px; border-radius: 50%;
        background: ${typeColors[d.type] || "#3b82f6"};
        border: 3px solid white; cursor: pointer;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        transition: transform 0.2s;
      `;
      el.addEventListener("mouseenter", () => { el.style.transform = "scale(1.3)"; });
      el.addEventListener("mouseleave", () => { el.style.transform = "scale(1)"; });

      const popup = new mapboxgl.Popup({ offset: 20, closeButton: false }).setHTML(`
        <div style="padding:8px;max-width:200px">
          <strong style="font-size:13px">${d.name}</strong>
          <p style="font-size:11px;color:#666;margin:4px 0">${d.description}</p>
          <div style="display:flex;gap:8px;font-size:10px;color:#999">
            <span>⭐ ${d.rating}</span>
            <span>${d.distance}</span>
            <span>${d.priceLevel}</span>
          </div>
        </div>
      `);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([d.coordinates.lng, d.coordinates.lat])
        .setPopup(popup)
        .addTo(map.current!);

      el.addEventListener("click", () => {
        setSelectedDiscoveryId(d.id);
        setActivePanel("discover");
      });

      markersRef.current.push(marker);
    });

    // Fit bounds
    if (discoveries.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      discoveries.forEach((d) => bounds.extend([d.coordinates.lng, d.coordinates.lat]));
      map.current.fitBounds(bounds, { padding: 80, duration: 1000 });
    }
  }, [discoveries, mapLoaded, clearMarkers]);

  // Add route waypoint markers
  useEffect(() => {
    if (!map.current || !mapLoaded || activePanel !== "route") return;

    const selected = routes.find((r) => r.id === selectedRouteId);
    if (!selected) return;

    clearMarkers();
    selected.waypoints.forEach((wp, i) => {
      const el = document.createElement("div");
      el.style.cssText = `
        width: 24px; height: 24px; border-radius: 50%;
        background: #10b981; border: 2px solid white;
        display: flex; align-items: center; justify-content: center;
        color: white; font-size: 11px; font-weight: bold;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      `;
      el.textContent = String(i + 1);

      const popup = new mapboxgl.Popup({ offset: 15, closeButton: false }).setHTML(`
        <div style="padding:6px"><strong style="font-size:12px">${wp.name}</strong><p style="font-size:10px;color:#666">${wp.note}</p></div>
      `);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([wp.coordinates.lng, wp.coordinates.lat])
        .setPopup(popup)
        .addTo(map.current!);
      markersRef.current.push(marker);
    });

    if (selected.waypoints.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      selected.waypoints.forEach((wp) => bounds.extend([wp.coordinates.lng, wp.coordinates.lat]));
      map.current.fitBounds(bounds, { padding: 80, duration: 1000 });
    }
  }, [selectedRouteId, routes, mapLoaded, activePanel, clearMarkers]);

  // Add tour stop markers
  useEffect(() => {
    if (!map.current || !mapLoaded || activePanel !== "tour" || !tourData) return;
    clearMarkers();

    tourData.stops.forEach((stop: TourStop, i: number) => {
      const isActive = activeTourStopId === stop.id;
      const el = document.createElement("div");
      el.style.cssText = `
        width: ${isActive ? 32 : 26}px; height: ${isActive ? 32 : 26}px; border-radius: 50%;
        background: ${isActive ? "#ec4899" : "#8b5cf6"}; border: 3px solid white;
        display: flex; align-items: center; justify-content: center;
        color: white; font-size: ${isActive ? 13 : 11}px; font-weight: bold;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3); cursor: pointer;
        transition: all 0.2s;
      `;
      el.textContent = String(i + 1);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([stop.coordinates.lng, stop.coordinates.lat])
        .addTo(map.current!);
      markersRef.current.push(marker);
    });

    if (tourData.stops.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      tourData.stops.forEach((s: TourStop) => bounds.extend([s.coordinates.lng, s.coordinates.lat]));
      map.current.fitBounds(bounds, { padding: 80, duration: 1000 });
    }
  }, [tourData, activeTourStopId, mapLoaded, activePanel, clearMarkers]);

  // Safety zone markers
  useEffect(() => {
    if (!map.current || !mapLoaded || activePanel !== "safety" || !safetyData) return;
    clearMarkers();

    safetyData.zones.forEach((zone: SafetyZone) => {
      const color = zone.safetyScore >= 7 ? "#10b981" : zone.safetyScore >= 4 ? "#eab308" : "#ef4444";
      const el = document.createElement("div");
      el.style.cssText = `
        width: 30px; height: 30px; border-radius: 50%;
        background: ${color}33; border: 2px solid ${color};
        display: flex; align-items: center; justify-content: center;
        font-size: 10px; font-weight: bold; color: ${color};
        box-shadow: 0 0 12px ${color}44;
      `;
      el.textContent = String(zone.safetyScore);

      const popup = new mapboxgl.Popup({ offset: 15, closeButton: false }).setHTML(`
        <div style="padding:6px"><strong style="font-size:12px">${zone.name}</strong>
        <p style="font-size:10px;color:#666">${zone.description}</p></div>
      `);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([zone.coordinates.lng, zone.coordinates.lat])
        .setPopup(popup)
        .addTo(map.current!);
      markersRef.current.push(marker);
    });

    if (safetyData.zones.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      safetyData.zones.forEach((z: SafetyZone) => bounds.extend([z.coordinates.lng, z.coordinates.lat]));
      map.current.fitBounds(bounds, { padding: 80, duration: 1000 });
    }
  }, [safetyData, mapLoaded, activePanel, clearMarkers]);

  // Handlers
  const handleDiscover = async (location: string, interests: string[]) => {
    const result = await query("discover", { location, interests });
    if (result) {
      setDiscoveries(result.discoveries || []);
      setLocalTip(result.localTip || "");
    }
  };

  const handleSelectDiscovery = (d: MapDiscovery) => {
    setSelectedDiscoveryId(d.id);
    map.current?.flyTo({ center: [d.coordinates.lng, d.coordinates.lat], zoom: 15, duration: 1000 });
  };

  const handleRouteSearch = async (from: string, to: string, prefs: string[]) => {
    const result = await query("route", { location: from, destination: to, transportPrefs: prefs });
    if (result) {
      setRoutes(result.routes || []);
      if (result.routes?.[0]) setSelectedRouteId(result.routes[0].id);
    }
  };

  const handleSelectRoute = (route: RouteOption) => {
    setSelectedRouteId(route.id);
  };

  const handleSafetySearch = async (location: string) => {
    const result = await query("safety", { location });
    if (result) setSafetyData(result);
  };

  const handleSafetyZoneSelect = (zone: SafetyZone) => {
    map.current?.flyTo({ center: [zone.coordinates.lng, zone.coordinates.lat], zoom: 15, duration: 1000 });
  };

  const handleTourSearch = async (location: string, interests: string[]) => {
    const result = await query("voice_tour", { location, interests });
    if (result) setTourData(result);
  };

  const handleTourStopSelect = (stop: TourStop) => {
    setActiveTourStopId(stop.id);
    map.current?.flyTo({ center: [stop.coordinates.lng, stop.coordinates.lat], zoom: 16, duration: 1000, pitch: 50 });
  };

  const togglePanel = (panel: ActivePanel) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        map.current?.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 14, duration: 1000 });
      },
      () => toast.error("Location access denied")
    );
  };

  if (!mapboxToken) {
    return (
      <div className="h-[calc(100vh-2rem)] flex items-center justify-center bg-gradient-to-b from-background to-muted/30 rounded-xl">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/20 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full bg-primary/50 animate-pulse" />
          </div>
          <p className="text-muted-foreground text-sm">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative rounded-xl overflow-hidden", isFullscreen ? "fixed inset-0 z-50" : "h-[calc(100vh-2rem)]")}>
      {/* Map container */}
      <div ref={mapContainer} className="absolute inset-0" />

      {/* Panels */}
      <AnimatePresence>
        {activePanel === "discover" && (
          <MapDiscoveryPanel
            discoveries={discoveries}
            localTip={localTip}
            loading={loading}
            onSearch={handleDiscover}
            onSelectDiscovery={handleSelectDiscovery}
            selectedId={selectedDiscoveryId}
            onClose={() => setActivePanel(null)}
          />
        )}
        {activePanel === "route" && (
          <MapRoutePanel
            routes={routes}
            loading={loading}
            onSearch={handleRouteSearch}
            onSelectRoute={handleSelectRoute}
            selectedRouteId={selectedRouteId}
            onClose={() => setActivePanel(null)}
          />
        )}
        {activePanel === "safety" && (
          <MapSafetyPanel
            safetyData={safetyData}
            loading={loading}
            onSearch={handleSafetySearch}
            onSelectZone={handleSafetyZoneSelect}
            onClose={() => setActivePanel(null)}
          />
        )}
        {activePanel === "tour" && (
          <VoiceTourPanel
            tourData={tourData}
            loading={loading}
            onSearch={handleTourSearch}
            onSelectStop={handleTourStopSelect}
            activeStopId={activeTourStopId}
            onClose={() => setActivePanel(null)}
          />
        )}
      </AnimatePresence>

      {/* Left toolbar */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
        {[
          { panel: "discover" as const, icon: Sparkles, label: "Discover", color: "from-violet-500 to-purple-500" },
          { panel: "route" as const, icon: Navigation, label: "Routes", color: "from-blue-500 to-cyan-500" },
          { panel: "safety" as const, icon: Shield, label: "Safety", color: "from-emerald-500 to-green-500" },
          { panel: "tour" as const, icon: Headphones, label: "Voice Tour", color: "from-pink-500 to-rose-500" },
        ].map(({ panel, icon: Icon, label, color }) => (
          <motion.div key={panel} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              onClick={() => togglePanel(panel)}
              className={cn(
                "h-11 gap-2 shadow-lg transition-all",
                activePanel === panel
                  ? `bg-gradient-to-r ${color} text-white border-0 shadow-xl`
                  : "bg-card/90 backdrop-blur-sm text-foreground hover:bg-card border border-border/50"
              )}
              size="sm"
            >
              <Icon className="w-4 h-4" />
              <span className="text-xs font-medium">{label}</span>
            </Button>
          </motion.div>
        ))}
      </div>

      {/* Right controls */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5">
        {[
          { icon: Locate, action: handleLocateMe, label: "My Location" },
          { icon: ZoomIn, action: () => map.current?.zoomIn(), label: "Zoom In" },
          { icon: ZoomOut, action: () => map.current?.zoomOut(), label: "Zoom Out" },
          { icon: isFullscreen ? Minimize2 : Maximize2, action: () => setIsFullscreen(!isFullscreen), label: "Fullscreen" },
        ].map(({ icon: Icon, action, label }) => (
          <Button
            key={label}
            variant="secondary"
            size="icon"
            className="h-9 w-9 bg-card/90 backdrop-blur-sm border border-border/50 shadow-md"
            onClick={action}
            title={label}
          >
            <Icon className="w-4 h-4" />
          </Button>
        ))}
      </div>

      {/* Map style switcher */}
      <div className="absolute bottom-4 right-4 z-10">
        <Button
          variant="secondary"
          size="sm"
          className="bg-card/90 backdrop-blur-sm border border-border/50 shadow-md gap-2"
          onClick={() => {
            const styles = [
              "mapbox://styles/mapbox/dark-v11",
              "mapbox://styles/mapbox/streets-v12",
              "mapbox://styles/mapbox/satellite-streets-v12",
              "mapbox://styles/mapbox/outdoors-v12",
            ];
            const current = map.current?.getStyle().sprite;
            const idx = styles.findIndex((s) => current?.toString().includes(s.split("/").pop()!.split("-")[0]));
            const next = styles[(idx + 1) % styles.length];
            map.current?.setStyle(next);
          }}
        >
          <Layers className="w-4 h-4" />
          <span className="text-xs">Map Style</span>
        </Button>
      </div>

      {/* Bottom info bar */}
      <div className="absolute bottom-4 left-4 z-10">
        <div className="bg-card/90 backdrop-blur-sm rounded-lg px-3 py-2 border border-border/50 shadow-md">
          <p className="text-[11px] text-muted-foreground">
            🗺️ AI-Powered Travel Map • Drag to explore • Click markers for details
          </p>
        </div>
      </div>
    </div>
  );
};

export default TravelMap;
