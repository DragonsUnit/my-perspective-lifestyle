import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useMapboxToken } from "@/hooks/useMapbox";

interface Props {
  pickup: string;
  dropoff: string;
}

const geocode = async (q: string, token: string) => {
  if (!q || q.trim().length < 3) return null;
  // Support "Lat X, Lng Y" string from geolocation
  const m = q.match(/Lat\s*(-?\d+\.?\d*)\s*,\s*Lng\s*(-?\d+\.?\d*)/i);
  if (m) return { lng: parseFloat(m[2]), lat: parseFloat(m[1]) };
  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json?limit=1&access_token=${token}`;
    const r = await fetch(url);
    const d = await r.json();
    const c = d?.features?.[0]?.center;
    return c ? { lng: c[0], lat: c[1] } : null;
  } catch {
    return null;
  }
};

export default function RideBookMiniMap({ pickup, dropoff }: Props) {
  const { token } = useMapboxToken();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const pickupMarker = useRef<mapboxgl.Marker | null>(null);
  const dropoffMarker = useRef<mapboxgl.Marker | null>(null);
  const [ready, setReady] = useState(false);

  // Init map
  useEffect(() => {
    if (!token || !containerRef.current || mapRef.current) return;
    mapboxgl.accessToken = token;
    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [80.7, 7.8],
      zoom: 6,
      attributionControl: false,
      interactive: false,
    });
    mapRef.current.on("load", () => {
      mapRef.current!.addSource("preview-route", {
        type: "geojson",
        data: { type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} },
      });
      mapRef.current!.addLayer({
        id: "preview-route-line",
        type: "line",
        source: "preview-route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "hsl(var(--primary))", "line-width": 3, "line-dasharray": [2, 2], "line-opacity": 0.85 },
      });
      setReady(true);
    });
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [token]);

  const pinEl = (color: string, label: string) => {
    const el = document.createElement("div");
    el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:28px;height:28px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:12px;">${label}</div>
      <div style="width:2px;height:6px;background:${color};"></div>
    </div>`;
    return el;
  };

  // Debounced geocode + marker update
  useEffect(() => {
    if (!ready || !token || !mapRef.current) return;
    const handle = setTimeout(async () => {
      const [p, d] = await Promise.all([geocode(pickup, token), geocode(dropoff, token)]);

      if (p) {
        if (!pickupMarker.current) {
          pickupMarker.current = new mapboxgl.Marker({ element: pinEl("hsl(160 70% 40%)", "A"), anchor: "bottom" })
            .setLngLat([p.lng, p.lat]).addTo(mapRef.current!);
        } else pickupMarker.current.setLngLat([p.lng, p.lat]);
      } else if (pickupMarker.current) { pickupMarker.current.remove(); pickupMarker.current = null; }

      if (d) {
        if (!dropoffMarker.current) {
          dropoffMarker.current = new mapboxgl.Marker({ element: pinEl("hsl(15 85% 55%)", "B"), anchor: "bottom" })
            .setLngLat([d.lng, d.lat]).addTo(mapRef.current!);
        } else dropoffMarker.current.setLngLat([d.lng, d.lat]);
      } else if (dropoffMarker.current) { dropoffMarker.current.remove(); dropoffMarker.current = null; }

      const src = mapRef.current!.getSource("preview-route") as mapboxgl.GeoJSONSource | undefined;
      if (p && d && src) {
        src.setData({
          type: "Feature",
          geometry: { type: "LineString", coordinates: [[p.lng, p.lat], [d.lng, d.lat]] },
          properties: {},
        });
        const bounds = new mapboxgl.LngLatBounds([p.lng, p.lat], [p.lng, p.lat]).extend([d.lng, d.lat]);
        mapRef.current!.fitBounds(bounds, { padding: 50, maxZoom: 13, duration: 600 });
      } else if (p || d) {
        const c = p || d!;
        mapRef.current!.flyTo({ center: [c.lng, c.lat], zoom: 12, duration: 600 });
        if (src) src.setData({ type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} });
      }
    }, 600);
    return () => clearTimeout(handle);
  }, [pickup, dropoff, ready, token]);

  return (
    <div className="relative w-full h-44 sm:h-52 rounded-2xl overflow-hidden border bg-muted">
      <div ref={containerRef} className="absolute inset-0" />
      {(!pickup && !dropoff) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="text-xs text-muted-foreground bg-background/70 backdrop-blur px-3 py-1 rounded-full">
            Enter pickup & destination to preview route
          </p>
        </div>
      )}
    </div>
  );
}
