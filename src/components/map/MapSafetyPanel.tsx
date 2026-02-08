import { useState } from "react";
import { motion } from "framer-motion";
import { Shield, Search, X, Phone, AlertTriangle, Sun, Moon, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { SafetyZone } from "@/hooks/useMapbox";

const safetyColors: Record<string, string> = {
  very_safe: "text-emerald-500",
  safe: "text-green-500",
  moderate: "text-yellow-500",
  caution: "text-orange-500",
  avoid: "text-red-500",
};

interface SafetyData {
  overallSafety: number;
  safetyLevel: string;
  zones: SafetyZone[];
  tips: string[];
  emergencyNumbers: { police: string; ambulance: string; embassy: string };
  wellLitAreas: string[];
  avoidAfterDark: string[];
}

interface MapSafetyPanelProps {
  safetyData: SafetyData | null;
  loading: boolean;
  onSearch: (location: string) => void;
  onSelectZone: (zone: SafetyZone) => void;
  onClose: () => void;
}

export const MapSafetyPanel = ({ safetyData, loading, onSearch, onSelectZone, onClose }: MapSafetyPanelProps) => {
  const [location, setLocation] = useState("");

  const handleSearch = () => {
    if (location.trim()) onSearch(location);
  };

  const safetyColor = (score: number) => {
    if (score >= 8) return "text-emerald-500";
    if (score >= 6) return "text-green-500";
    if (score >= 4) return "text-yellow-500";
    if (score >= 2) return "text-orange-500";
    return "text-red-500";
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
          <Shield className="w-5 h-5 text-emerald-500" />
          <h3 className="font-display font-bold text-foreground">Safety Map</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="p-4 border-b border-border/50">
        <div className="flex gap-2">
          <Input
            placeholder="Analyze safety for..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1"
          />
          <Button onClick={handleSearch} disabled={loading} size="icon">
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {loading && (
            <div className="flex flex-col items-center gap-3 py-12">
              <div className="w-10 h-10 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <p className="text-sm text-muted-foreground">Analyzing safety...</p>
            </div>
          )}

          {!loading && safetyData && (
            <>
              {/* Overall Score */}
              <div className="text-center p-4 rounded-xl bg-muted/50">
                <p className={cn("text-4xl font-bold", safetyColor(safetyData.overallSafety))}>
                  {safetyData.overallSafety}/10
                </p>
                <p className={cn("text-sm font-semibold capitalize mt-1", safetyColors[safetyData.safetyLevel])}>
                  {safetyData.safetyLevel.replace("_", " ")}
                </p>
              </div>

              {/* Emergency Numbers */}
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 space-y-1">
                <p className="text-xs font-semibold text-destructive flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Emergency Numbers
                </p>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div><span className="text-muted-foreground">Police:</span> <span className="font-mono font-semibold">{safetyData.emergencyNumbers.police}</span></div>
                  <div><span className="text-muted-foreground">Ambulance:</span> <span className="font-mono font-semibold">{safetyData.emergencyNumbers.ambulance}</span></div>
                  <div><span className="text-muted-foreground">Embassy:</span> <span className="font-mono font-semibold">{safetyData.emergencyNumbers.embassy}</span></div>
                </div>
              </div>

              {/* Zones */}
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Safety Zones</p>
                {safetyData.zones.map((zone, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="p-3 rounded-xl border border-border/50 mb-2 cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => onSelectZone(zone)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {zone.name}
                      </span>
                      <span className={cn("text-sm font-bold", safetyColor(zone.safetyScore))}>{zone.safetyScore}/10</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{zone.description}</p>
                    {zone.timeDependent && (
                      <p className="text-[10px] text-amber-500 mt-1 flex items-center gap-1">
                        <Moon className="w-3 h-3" /> Safety varies by time of day
                      </p>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Well-lit Areas */}
              {safetyData.wellLitAreas.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
                    <Sun className="w-3 h-3" /> Well-lit Areas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {safetyData.wellLitAreas.map((area, i) => (
                      <span key={i} className="text-[11px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded-full">{area}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Avoid After Dark */}
              {safetyData.avoidAfterDark.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-orange-500" /> Avoid After Dark
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {safetyData.avoidAfterDark.map((area, i) => (
                      <span key={i} className="text-[11px] bg-orange-500/10 text-orange-600 dark:text-orange-400 px-2 py-1 rounded-full">{area}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Tips */}
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Safety Tips</p>
                <ul className="space-y-1.5">
                  {safetyData.tips.map((tip, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                      <Shield className="w-3 h-3 mt-0.5 shrink-0 text-primary" /> {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {!loading && !safetyData && (
            <div className="text-center py-12">
              <Shield className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Search a location to analyze safety</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
};
