import { useState } from "react";
import { motion } from "framer-motion";
import {
  Navigation, Shield, TreePine, Leaf, X, Search,
  Footprints, Bus, Bike, Car, Ship, Clock, DollarSign, AlertTriangle, Accessibility,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { RouteOption } from "@/hooks/useMapbox";

const routeTypeConfig: Record<string, { icon: typeof Navigation; color: string; label: string }> = {
  fastest: { icon: Navigation, color: "text-blue-500", label: "Fastest" },
  safest: { icon: Shield, color: "text-emerald-500", label: "Safest" },
  scenic: { icon: TreePine, color: "text-amber-500", label: "Scenic" },
  eco_friendly: { icon: Leaf, color: "text-green-500", label: "Eco-Friendly" },
};

const modeIcons: Record<string, typeof Footprints> = {
  walking: Footprints,
  transit: Bus,
  bicycle: Bike,
  bike: Bike,
  car: Car,
  taxi: Car,
  ferry: Ship,
  "ride-hailing": Car,
  "public transport": Bus,
};

interface MapRoutePanelProps {
  routes: RouteOption[];
  loading: boolean;
  onSearch: (from: string, to: string, prefs: string[]) => void;
  onSelectRoute: (route: RouteOption) => void;
  selectedRouteId: string | null;
  onClose: () => void;
}

const transportOptions = ["Walking", "Public Transport", "Bicycle", "Car", "Ride-hailing", "Ferry"];

export const MapRoutePanel = ({
  routes,
  loading,
  onSearch,
  onSelectRoute,
  selectedRouteId,
  onClose,
}: MapRoutePanelProps) => {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedTransport, setSelectedTransport] = useState<string[]>(["Walking", "Public Transport"]);

  const toggleTransport = (t: string) => {
    setSelectedTransport((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const handleSearch = () => {
    if (from.trim() && to.trim()) {
      onSearch(from, to, selectedTransport);
    }
  };

  return (
    <motion.div
      initial={{ x: -320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: -320, opacity: 0 }}
      className="absolute top-0 left-0 bottom-0 w-[360px] z-20 glass-strong flex flex-col"
    >
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-primary" />
          <h3 className="font-display font-bold text-foreground">Route Planner</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="p-4 space-y-3 border-b border-border/50">
        <Input placeholder="From..." value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input placeholder="To..." value={to} onChange={(e) => setTo(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSearch()} />
        <div className="flex flex-wrap gap-1.5">
          {transportOptions.map((t) => (
            <Badge
              key={t}
              variant={selectedTransport.includes(t) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleTransport(t)}
            >
              {t}
            </Badge>
          ))}
        </div>
        <Button onClick={handleSearch} disabled={loading} className="w-full">
          <Search className="w-4 h-4 mr-2" /> Find Routes
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          {loading && (
            <div className="flex flex-col items-center gap-3 py-12">
              <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <p className="text-sm text-muted-foreground">Planning routes...</p>
            </div>
          )}

          {!loading &&
            routes.map((route) => {
              const config = routeTypeConfig[route.type] || routeTypeConfig.fastest;
              const Icon = config.icon;
              return (
                <motion.div
                  key={route.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "p-3 rounded-xl border cursor-pointer transition-all",
                    selectedRouteId === route.id
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-border/50 hover:border-primary/30 hover:bg-muted/50"
                  )}
                  onClick={() => onSelectRoute(route)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Icon className={cn("w-5 h-5", config.color)} />
                      <h4 className="text-sm font-semibold text-foreground">{route.label}</h4>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">{config.label}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{route.description}</p>

                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground mb-2">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {route.duration}</span>
                    <span>{route.distance}</span>
                    <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" /> {route.estimatedCost}</span>
                  </div>

                  <div className="flex gap-1.5 mb-2">
                    {route.transportModes.map((m, i) => {
                      const ModeIcon = modeIcons[m.mode.toLowerCase()] || Footprints;
                      return (
                        <div key={i} className="flex items-center gap-1 text-[10px] bg-muted/80 px-2 py-1 rounded-full">
                          <ModeIcon className="w-3 h-3" /> {m.mode}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-[10px]">
                      <Shield className="w-3 h-3 text-emerald-500" /> {route.safetyScore}/10
                    </div>
                    <div className="flex items-center gap-1 text-[10px]">
                      <TreePine className="w-3 h-3 text-amber-500" /> {route.scenicScore}/10
                    </div>
                    <div className="flex items-center gap-1 text-[10px]">
                      <Leaf className="w-3 h-3 text-green-500" /> {route.ecoScore}/10
                    </div>
                    {route.accessibility?.wheelchairFriendly && (
                      <Accessibility className="w-3 h-3 text-blue-500 ml-auto" />
                    )}
                  </div>

                  {route.warnings.length > 0 && (
                    <div className="mt-2 p-2 rounded-lg bg-destructive/10 text-[10px] text-destructive flex items-start gap-1">
                      <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                      {route.warnings[0]}
                    </div>
                  )}
                </motion.div>
              );
            })}

          {!loading && routes.length === 0 && (
            <div className="text-center py-12">
              <Navigation className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Enter origin and destination</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
};
