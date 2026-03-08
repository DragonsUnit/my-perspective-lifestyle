import { useEffect, useRef, useState, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { supabase } from "@/integrations/supabase/client";

interface RiderMapViewProps {
  riderLocation: { latitude: number; longitude: number; heading?: number } | null;
  pickupCoords: { lat: number; lng: number } | null;
  dropoffCoords: { lat: number; lng: number } | null;
  status: string;
  pickupLabel?: string;
  dropoffLabel?: string;
}

const STATUS_COLORS: Record<string, string> = {
  assigned: "#3b82f6",
  verifying: "#eab308",
  picked_up: "#f97316",
  en_route: "#8b5cf6",
  arrived: "#22c55e",
  delivered: "#10b981",
};

export default function RiderMapView({
  riderLocation, pickupCoords, dropoffCoords, status,
  pickupLabel = "Restaurant", dropoffLabel = "Customer",
}: RiderMapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const riderMarker = useRef<mapboxgl.Marker | null>(null);
  const pickupMarker = useRef<mapboxgl.Marker | null>(null);
  const dropoffMarker = useRef<mapboxgl.Marker | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Fetch mapbox token
  useEffect(() => {
    const fetchToken = async () => {
      try {
        const { data } = await supabase.functions.invoke("ai-map-assistant", {
          body: { action: "discover", location: "init" },
        });
        if (data?.mapboxToken) setToken(data.mapboxToken);
      } catch (e) {
        console.error("Failed to fetch mapbox token:", e);
      }
    };
    fetchToken();
  }, []);

  // Initialize map
  useEffect(() => {
    if (!token || !mapContainer.current || map.current) return;
    mapboxgl.accessToken = token;

    const center: [number, number] = riderLocation
      ? [riderLocation.longitude, riderLocation.latitude]
      : pickupCoords
      ? [pickupCoords.lng, pickupCoords.lat]
      : [-73.985, 40.748];

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center,
      zoom: 14,
      pitch: 45,
      bearing: 0,
      antialias: true,
    });

    map.current.addControl(new mapboxgl.NavigationControl({ showCompass: true }), "top-right");

    map.current.on("load", () => {
      // Add 3D buildings
      const layers = map.current!.getStyle().layers;
      const labelLayerId = layers?.find(
        (layer) => layer.type === "symbol" && (layer as any).layout?.["text-field"]
      )?.id;

      map.current!.addLayer(
        {
          id: "3d-buildings",
          source: "composite",
          "source-layer": "building",
          filter: ["==", "extrude", "true"],
          type: "fill-extrusion",
          minzoom: 12,
          paint: {
            "fill-extrusion-color": "#1a1a2e",
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-base": ["get", "min_height"],
            "fill-extrusion-opacity": 0.7,
          },
        },
        labelLayerId
      );

      // Route source
      map.current!.addSource("route", {
        type: "geojson",
        data: { type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} },
      });

      // Route casing (glow)
      map.current!.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": STATUS_COLORS[status] || "#8b5cf6",
          "line-width": 12,
          "line-opacity": 0.3,
        },
      });

      // Route line
      map.current!.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": STATUS_COLORS[status] || "#8b5cf6",
          "line-width": 5,
          "line-opacity": 0.9,
        },
      });

      // Animated dash
      map.current!.addLayer({
        id: "route-dash",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#ffffff",
          "line-width": 2,
          "line-dasharray": [0, 4, 3],
          "line-opacity": 0.6,
        },
      });

      setMapReady(true);
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [token]);

  // Create custom marker elements
  const createRiderEl = useCallback(() => {
    const el = document.createElement("div");
    el.className = "rider-marker";
    el.innerHTML = `
      <div style="position:relative;width:48px;height:48px;">
        <div style="position:absolute;inset:0;border-radius:50%;background:${STATUS_COLORS[status] || "#8b5cf6"};opacity:0.3;animation:pulse-ring 2s ease-out infinite;"></div>
        <div style="position:absolute;inset:6px;border-radius:50%;background:${STATUS_COLORS[status] || "#8b5cf6"};border:3px solid white;box-shadow:0 4px 20px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="18.5" cy="18.5" r="3.5"/><circle cx="5.5" cy="18.5" r="3.5"/>
            <path d="M15 5l1 7H5l2-7h8z"/><path d="M5.5 15V5"/>
          </svg>
        </div>
      </div>
    `;
    return el;
  }, [status]);

  const createPinEl = useCallback((color: string, emoji: string) => {
    const el = document.createElement("div");
    el.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="width:40px;height:40px;border-radius:12px;background:${color};border:3px solid white;box-shadow:0 4px 16px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:18px;">
          ${emoji}
        </div>
        <div style="width:3px;height:10px;background:${color};border-radius:0 0 2px 2px;"></div>
        <div style="width:8px;height:4px;border-radius:50%;background:rgba(0,0,0,0.2);"></div>
      </div>
    `;
    return el;
  }, []);

  // Update markers
  useEffect(() => {
    if (!map.current || !mapReady) return;

    // Rider marker
    if (riderLocation) {
      if (!riderMarker.current) {
        riderMarker.current = new mapboxgl.Marker({
          element: createRiderEl(),
          anchor: "center",
        })
          .setLngLat([riderLocation.longitude, riderLocation.latitude])
          .addTo(map.current);
      } else {
        riderMarker.current.setLngLat([riderLocation.longitude, riderLocation.latitude]);
      }
    }

    // Pickup marker
    if (pickupCoords) {
      if (!pickupMarker.current) {
        pickupMarker.current = new mapboxgl.Marker({
          element: createPinEl("#f97316", "🍽️"),
          anchor: "bottom",
        })
          .setLngLat([pickupCoords.lng, pickupCoords.lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 }).setText(pickupLabel))
          .addTo(map.current);
      }
    }

    // Dropoff marker
    if (dropoffCoords) {
      if (!dropoffMarker.current) {
        dropoffMarker.current = new mapboxgl.Marker({
          element: createPinEl("#22c55e", "📍"),
          anchor: "bottom",
        })
          .setLngLat([dropoffCoords.lng, dropoffCoords.lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 }).setText(dropoffLabel))
          .addTo(map.current);
      }
    }
  }, [riderLocation, pickupCoords, dropoffCoords, mapReady, status]);

  // Fetch and draw route
  useEffect(() => {
    if (!map.current || !mapReady || !token) return;

    const from = riderLocation
      ? { lng: riderLocation.longitude, lat: riderLocation.latitude }
      : null;

    // Determine destination based on status
    const isPrePickup = ["assigned", "verifying"].includes(status);
    const to = isPrePickup ? pickupCoords : dropoffCoords;

    if (!from || !to) return;

    const fetchRoute = async () => {
      try {
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${from.lng},${from.lat};${to.lng},${to.lat}?geometries=geojson&overview=full&access_token=${token}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.routes?.[0]) {
          const route = data.routes[0].geometry;
          (map.current!.getSource("route") as mapboxgl.GeoJSONSource)?.setData({
            type: "Feature",
            geometry: route,
            properties: {},
          });
        }
      } catch (e) {
        console.error("Route fetch failed:", e);
      }
    };

    fetchRoute();
  }, [riderLocation, pickupCoords, dropoffCoords, status, mapReady, token]);

  // Fit bounds when all points available
  useEffect(() => {
    if (!map.current || !mapReady) return;

    const points: [number, number][] = [];
    if (riderLocation) points.push([riderLocation.longitude, riderLocation.latitude]);
    if (pickupCoords) points.push([pickupCoords.lng, pickupCoords.lat]);
    if (dropoffCoords) points.push([dropoffCoords.lng, dropoffCoords.lat]);

    if (points.length >= 2) {
      const bounds = new mapboxgl.LngLatBounds(points[0], points[0]);
      points.forEach((p) => bounds.extend(p));
      map.current.fitBounds(bounds, { padding: { top: 80, bottom: 300, left: 60, right: 60 }, maxZoom: 16 });
    } else if (points.length === 1) {
      map.current.flyTo({ center: points[0], zoom: 15 });
    }
  }, [pickupCoords, dropoffCoords, mapReady]);

  // Update route color on status change
  useEffect(() => {
    if (!map.current || !mapReady) return;
    const color = STATUS_COLORS[status] || "#8b5cf6";
    if (map.current.getLayer("route-line")) {
      map.current.setPaintProperty("route-line", "line-color", color);
      map.current.setPaintProperty("route-casing", "line-color", color);
    }
  }, [status, mapReady]);

  if (!token) {
    return (
      <div className="w-full h-full bg-muted flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-muted-foreground">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.3; }
          100% { transform: scale(2); opacity: 0; }
        }
      `}</style>
      <div ref={mapContainer} className="w-full h-full" />
    </>
  );
}
