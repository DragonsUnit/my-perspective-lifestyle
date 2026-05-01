import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useMapboxToken } from "@/hooks/useMapbox";

export interface LngLat { lng: number; lat: number; }
export interface RouteInfo { distanceKm: number; durationMin: number; geometry: GeoJSON.LineString | null; }

interface Props {
  pickup: LngLat | null;
  dropoff: LngLat | null;
  driverLocation?: LngLat | null;
  onRoute?: (info: RouteInfo) => void;
  className?: string;
  interactive?: boolean;
  dark?: boolean;
}

const pinEl = (color: string, label: string) => {
  const el = document.createElement("div");
  el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 6px 12px rgba(0,0,0,.35));">
    <div style="width:34px;height:34px;border-radius:50%;background:${color};border:3px solid white;display:flex;align-items:center;justify-content:center;color:white;font-weight:800;font-size:13px;">${label}</div>
    <div style="width:3px;height:10px;background:${color};"></div>
    <div style="width:10px;height:5px;border-radius:50%;background:rgba(0,0,0,0.25);"></div>
  </div>`;
  return el;
};

const carEl = () => {
  const el = document.createElement("div");
  el.innerHTML = `<div style="position:relative;width:46px;height:46px;">
    <div style="position:absolute;inset:0;border-radius:50%;background:#10b981;opacity:0.25;animation:rb-pulse 2s ease-out infinite;"></div>
    <div style="position:absolute;inset:8px;border-radius:50%;background:#0f172a;border:3px solid #10b981;display:flex;align-items:center;justify-content:center;font-size:16px;">🚗</div>
  </div>`;
  return el;
};

export default function RideBookingMap({
  pickup, dropoff, driverLocation,
  onRoute, className, interactive = true, dark = true,
}: Props) {
  const { token } = useMapboxToken();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const pickupMarker = useRef<mapboxgl.Marker | null>(null);
  const dropoffMarker = useRef<mapboxgl.Marker | null>(null);
  const driverMarker = useRef<mapboxgl.Marker | null>(null);
  const [ready, setReady] = useState(false);

  // Init
  useEffect(() => {
    if (!token || !containerRef.current || mapRef.current) return;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: dark ? "mapbox://styles/mapbox/dark-v11" : "mapbox://styles/mapbox/light-v11",
      center: pickup ? [pickup.lng, pickup.lat] : [79.8612, 6.9271],
      zoom: 12,
      pitch: 45,
      bearing: -10,
      antialias: true,
      attributionControl: false,
      interactive,
    });
    mapRef.current = map;
    if (interactive) map.addControl(new mapboxgl.NavigationControl({ showCompass: false, visualizePitch: true }), "top-right");

    map.on("load", () => {
      // 3D buildings
      const layers = map.getStyle().layers;
      const labelLayerId = layers?.find(l => l.type === "symbol" && (l as any).layout?.["text-field"])?.id;
      try {
        map.addLayer({
          id: "rb-3d-buildings", source: "composite", "source-layer": "building",
          filter: ["==", "extrude", "true"], type: "fill-extrusion", minzoom: 13,
          paint: {
            "fill-extrusion-color": dark ? "#1a1f2e" : "#e8ecf3",
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-base": ["get", "min_height"],
            "fill-extrusion-opacity": 0.7,
          },
        }, labelLayerId);
      } catch {}

      map.addSource("rb-route", {
        type: "geojson",
        data: { type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} },
      });
      map.addLayer({
        id: "rb-route-glow", type: "line", source: "rb-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#10b981", "line-width": 14, "line-opacity": 0.18, "line-blur": 6 },
      });
      map.addLayer({
        id: "rb-route-line", type: "line", source: "rb-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#10b981", "line-width": 5, "line-opacity": 0.95 },
      });
      map.addLayer({
        id: "rb-route-dash", type: "line", source: "rb-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#ffffff", "line-width": 2, "line-dasharray": [0, 4, 3], "line-opacity": 0.7 },
      });
      setReady(true);
    });

    return () => { map.remove(); mapRef.current = null; };
  }, [token, dark, interactive]);

  // Markers
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current;
    if (pickup) {
      if (!pickupMarker.current) pickupMarker.current = new mapboxgl.Marker({ element: pinEl("#10b981", "A"), anchor: "bottom" }).setLngLat([pickup.lng, pickup.lat]).addTo(map);
      else pickupMarker.current.setLngLat([pickup.lng, pickup.lat]);
    } else if (pickupMarker.current) { pickupMarker.current.remove(); pickupMarker.current = null; }

    if (dropoff) {
      if (!dropoffMarker.current) dropoffMarker.current = new mapboxgl.Marker({ element: pinEl("#f97316", "B"), anchor: "bottom" }).setLngLat([dropoff.lng, dropoff.lat]).addTo(map);
      else dropoffMarker.current.setLngLat([dropoff.lng, dropoff.lat]);
    } else if (dropoffMarker.current) { dropoffMarker.current.remove(); dropoffMarker.current = null; }
  }, [pickup, dropoff, ready]);

  // Driver
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    if (driverLocation) {
      if (!driverMarker.current) driverMarker.current = new mapboxgl.Marker({ element: carEl(), anchor: "center" }).setLngLat([driverLocation.lng, driverLocation.lat]).addTo(mapRef.current);
      else driverMarker.current.setLngLat([driverLocation.lng, driverLocation.lat]);
    } else if (driverMarker.current) { driverMarker.current.remove(); driverMarker.current = null; }
  }, [driverLocation, ready]);

  // Route + camera
  useEffect(() => {
    if (!ready || !mapRef.current || !token) return;
    const map = mapRef.current;
    const src = map.getSource("rb-route") as mapboxgl.GeoJSONSource | undefined;

    const fit = (pts: [number, number][]) => {
      if (pts.length >= 2) {
        const b = new mapboxgl.LngLatBounds(pts[0], pts[0]);
        pts.forEach(p => b.extend(p));
        map.fitBounds(b, { padding: { top: 80, bottom: 360, left: 60, right: 60 }, maxZoom: 15, duration: 800 });
      } else if (pts.length === 1) {
        map.flyTo({ center: pts[0], zoom: 14, duration: 700 });
      }
    };

    if (pickup && dropoff) {
      (async () => {
        try {
          const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?geometries=geojson&overview=full&access_token=${token}`;
          const r = await fetch(url);
          const d = await r.json();
          const route = d?.routes?.[0];
          if (route && src) {
            src.setData({ type: "Feature", geometry: route.geometry, properties: {} });
            const coords = route.geometry.coordinates as [number, number][];
            fit(coords);
            onRoute?.({ distanceKm: route.distance / 1000, durationMin: route.duration / 60, geometry: route.geometry });
          }
        } catch {
          if (src) src.setData({ type: "Feature", geometry: { type: "LineString", coordinates: [[pickup.lng, pickup.lat], [dropoff.lng, dropoff.lat]] }, properties: {} });
          fit([[pickup.lng, pickup.lat], [dropoff.lng, dropoff.lat]]);
        }
      })();
    } else {
      if (src) src.setData({ type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} });
      onRoute?.({ distanceKm: 0, durationMin: 0, geometry: null });
      const pts: [number, number][] = [];
      if (pickup) pts.push([pickup.lng, pickup.lat]);
      if (dropoff) pts.push([dropoff.lng, dropoff.lat]);
      fit(pts);
    }
  }, [pickup, dropoff, ready, token]);

  return (
    <>
      <style>{`@keyframes rb-pulse { 0%{transform:scale(1);opacity:.3} 100%{transform:scale(2.2);opacity:0} }`}</style>
      <div ref={containerRef} className={className ?? "absolute inset-0"} />
    </>
  );
}
