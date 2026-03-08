import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { MapPin, Plus, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ARMarker {
  id: string;
  name: string;
  type: string;
  description: string;
  narration: string;
  authenticityScore: number;
  moodTags: string[];
  moodCompatibility: number;
  distance: string;
  bearing: number;
  elevation: number;
  arScale: number;
  icon: string;
  color: string;
}

interface ARMarkerOverlayProps {
  markers: ARMarker[];
  selectedId: string | null;
  onSelect: (marker: ARMarker) => void;
  onAddToItinerary: (marker: ARMarker) => void;
  onNarrate: (marker: ARMarker) => void;
}

const moodColors: Record<string, string> = {
  calm: "bg-sky-500/80",
  adventurous: "bg-orange-500/80",
  romantic: "bg-pink-500/80",
  energetic: "bg-yellow-500/80",
  reflective: "bg-violet-500/80",
};

export const ARMarkerOverlay = ({ markers, selectedId, onSelect, onAddToItinerary, onNarrate }: ARMarkerOverlayProps) => {
  return (
    <div className="absolute inset-0">
      {markers.map((marker, i) => {
        const isSelected = selectedId === marker.id;
        // Position markers based on bearing/elevation for simulated AR
        const x = 10 + ((marker.bearing / 360) * 80); // % from left
        const y = 30 + (marker.elevation * -3) + (i * 5); // % from top

        return (
          <motion.div
            key={marker.id}
            className="absolute"
            style={{ left: `${x}%`, top: `${y}%` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.12, type: "spring", stiffness: 200 }}
          >
            {/* Marker pin */}
            <motion.button
              onClick={() => onSelect(marker)}
              className={cn(
                "relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-full backdrop-blur-md border border-white/20 shadow-lg cursor-pointer transition-all",
                isSelected ? "bg-primary/90 text-primary-foreground scale-110" : "bg-black/50 text-white hover:bg-black/70"
              )}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              style={{ transform: `scale(${marker.arScale * 0.9})` }}
            >
              <span className="text-base">{marker.icon}</span>
              <span className="text-xs font-semibold whitespace-nowrap max-w-[100px] truncate">{marker.name}</span>
              <span className="text-[10px] opacity-70">{marker.distance}</span>

              {/* Pulse ring */}
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-primary/40"
                animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </motion.button>

            {/* Expanded card */}
            <AnimatePresence>
              {isSelected && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 bg-black/80 backdrop-blur-xl rounded-xl border border-white/10 p-3 shadow-2xl z-20"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="text-white font-bold text-sm">{marker.name}</h4>
                      <p className="text-white/60 text-xs capitalize">{marker.type.replace("_", " ")}</p>
                    </div>
                    <div className="flex items-center gap-1 bg-primary/20 px-2 py-0.5 rounded-full">
                      <span className="text-primary text-[10px] font-bold">{marker.authenticityScore}%</span>
                      <span className="text-white/50 text-[9px]">authentic</span>
                    </div>
                  </div>

                  <p className="text-white/80 text-xs leading-relaxed mb-2">{marker.description}</p>

                  {/* Mood tags */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {marker.moodTags.map((tag) => (
                      <span key={tag} className={cn("px-1.5 py-0.5 rounded text-[9px] font-semibold text-white", moodColors[tag] || "bg-white/20")}>
                        {tag}
                      </span>
                    ))}
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-500/60 text-white">
                      {marker.moodCompatibility}% match
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 h-7 text-xs bg-primary hover:bg-primary/90"
                      onClick={() => onAddToItinerary(marker)}
                    >
                      <Plus className="w-3 h-3 mr-1" /> Add to Trip
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-white hover:bg-white/10"
                      onClick={() => onNarrate(marker)}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
};
