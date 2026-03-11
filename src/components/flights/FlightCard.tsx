import { motion, AnimatePresence } from "framer-motion";
import { Plane, Luggage, Leaf, MapPin, Trophy, Zap, DollarSign, ChevronDown, Wifi, UtensilsCrossed, Armchair } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
  aircraft_type?: string; wifi?: boolean; meal?: boolean; legroom?: string;
  on_time_percentage?: number;
}

interface FlightCardProps {
  flight: Flight;
  index: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
  originCode: string;
  destCode: string;
  bestValue?: string;
  fastest?: string;
  cheapest?: string;
}

const getTagStyle = (tag: string) => {
  const t = tag.toLowerCase();
  if (t.includes("best value")) return { icon: <Trophy className="w-3 h-3" />, class: "bg-amber-500/10 text-amber-600 border-amber-500/20" };
  if (t.includes("fastest")) return { icon: <Zap className="w-3 h-3" />, class: "bg-blue-500/10 text-blue-600 border-blue-500/20" };
  if (t.includes("cheapest")) return { icon: <DollarSign className="w-3 h-3" />, class: "bg-green-500/10 text-green-600 border-green-500/20" };
  if (t.includes("eco")) return { icon: <Leaf className="w-3 h-3" />, class: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" };
  return { icon: null, class: "" };
};

export default function FlightCard({ flight, index, isSelected, onSelect, originCode, destCode, bestValue, fastest, cheapest }: FlightCardProps) {
  const isHighlighted = flight.id === bestValue || flight.id === fastest || flight.id === cheapest;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.07, type: "spring", stiffness: 300, damping: 25 }}
      layout
    >
      <Card
        className={`cursor-pointer transition-all duration-300 group ${
          isSelected
            ? "ring-2 ring-primary border-primary shadow-lg shadow-primary/10"
            : isHighlighted
            ? "border-primary/30 hover:border-primary/50 hover:shadow-md"
            : "hover:border-primary/20 hover:shadow-sm"
        }`}
        onClick={() => onSelect(flight.id)}
      >
        <CardContent className="p-5">
          <div className="flex items-center justify-between flex-wrap gap-4">
            {/* Airline info */}
            <div className="flex items-center gap-5">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="text-center min-w-[90px] p-2 rounded-lg bg-muted/50"
              >
                <p className="font-bold text-sm">{flight.airline}</p>
                <p className="text-xs text-muted-foreground">{flight.flight_number}</p>
                {flight.aircraft_type && (
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5">{flight.aircraft_type}</p>
                )}
              </motion.div>

              {/* Time display */}
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-bold text-lg tabular-nums">{flight.departure_time}</p>
                  <p className="text-xs text-muted-foreground font-medium">{originCode}</p>
                </div>

                <div className="flex flex-col items-center min-w-[130px]">
                  <p className="text-xs text-muted-foreground mb-1">{flight.duration}</p>
                  <div className="w-full h-[2px] bg-border relative">
                    {/* Animated plane on line */}
                    <motion.div
                      initial={{ left: "0%" }}
                      animate={isSelected ? { left: ["0%", "100%", "0%"] } : { left: "85%" }}
                      transition={isSelected ? { repeat: Infinity, duration: 3, ease: "easeInOut" } : {}}
                      className="absolute -top-[7px]"
                    >
                      <Plane className="w-4 h-4 text-primary" />
                    </motion.div>
                    {/* Stop dots */}
                    {flight.stop_cities?.map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                        className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-accent border border-background"
                        style={{ left: `${((i + 1) / (flight.stops + 1)) * 100}%` }}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {flight.stops === 0 ? (
                      <span className="text-green-600 font-medium">Direct</span>
                    ) : (
                      `${flight.stops} stop${flight.stops > 1 ? "s" : ""}`
                    )}
                  </p>
                </div>

                <div>
                  <p className="font-bold text-lg tabular-nums">{flight.arrival_time}</p>
                  <p className="text-xs text-muted-foreground font-medium">{destCode}</p>
                </div>
              </div>
            </div>

            {/* Price + amenity icons + tags */}
            <div className="text-right space-y-1">
              <motion.p
                key={flight.price}
                initial={{ scale: 1.2, color: "hsl(var(--primary))" }}
                animate={{ scale: 1 }}
                className="text-2xl font-bold text-primary tabular-nums"
              >
                ${flight.price.toLocaleString()}
              </motion.p>
              <p className="text-xs text-muted-foreground capitalize">{flight.cabin_class}</p>

              {/* Amenity icons */}
              <div className="flex gap-2 justify-end text-muted-foreground/60">
                {flight.wifi && <Wifi className="w-3.5 h-3.5" title="Wi-Fi" />}
                {flight.meal && <UtensilsCrossed className="w-3.5 h-3.5" title="Meal included" />}
                {flight.legroom && <Armchair className="w-3.5 h-3.5" title={flight.legroom} />}
              </div>

              <div className="flex gap-1 justify-end flex-wrap">
                {flight.tags?.map((tag, j) => {
                  const style = getTagStyle(tag);
                  return (
                    <Badge key={j} variant="outline" className={`text-[10px] gap-1 ${style.class}`}>
                      {style.icon}{tag}
                    </Badge>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Expand chevron */}
          <div className="flex justify-center mt-2">
            <motion.div animate={{ rotate: isSelected ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown className="w-4 h-4 text-muted-foreground/40" />
            </motion.div>
          </div>

          {/* Expanded details */}
          <AnimatePresence>
            {isSelected && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-4 pt-4 border-t border-border space-y-3">
                  <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                    {flight.baggage && (
                      <motion.span initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="flex items-center gap-1.5">
                        <Luggage className="w-4 h-4" />{flight.baggage}
                      </motion.span>
                    )}
                    {flight.co2_kg && (
                      <motion.span initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="flex items-center gap-1.5">
                        <Leaf className="w-4 h-4 text-green-500" />{flight.co2_kg}kg CO₂
                      </motion.span>
                    )}
                    {flight.on_time_percentage && (
                      <motion.span initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-500" />{flight.on_time_percentage}% on-time
                      </motion.span>
                    )}
                  </div>

                  {/* Stop cities */}
                  {flight.stop_cities && flight.stop_cities.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Layovers</p>
                      {flight.stop_cities.map((sc, k) => (
                        <motion.div
                          key={k}
                          initial={{ x: -15, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: 0.2 + k * 0.1 }}
                          className="flex items-center gap-2 text-sm p-2 rounded-lg bg-muted/30"
                        >
                          <MapPin className="w-4 h-4 text-accent" />
                          <span className="font-medium">{sc.city}</span>
                          <span className="text-muted-foreground">({sc.code})</span>
                          {sc.layover && <span className="text-xs text-muted-foreground ml-auto">{sc.layover} layover</span>}
                        </motion.div>
                      ))}
                    </div>
                  )}

                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                    <Button className="w-full rounded-xl gap-2 mt-2" size="lg">
                      <Plane className="w-4 h-4" /> Select this flight
                    </Button>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}
