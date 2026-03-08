import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, ChevronLeft, ChevronRight, Volume2, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TimeLayer {
  id: string;
  era: string;
  year: number;
  title: string;
  description: string;
  narration: string;
  visualChanges: string;
  keyFigures: string[];
  atmosphere: string;
  modelHints: {
    style: string;
    materials: string;
    colorPalette: string[];
    scale: number;
  };
  funFact: string;
  soundscape: string;
}

interface HistoricalData {
  landmark: string;
  currentEra: string;
  timeLayers: TimeLayer[];
  transitionNarration: string;
}

interface ARHistoricalLayerProps {
  data: HistoricalData | null;
  visible: boolean;
  onNarrate: (text: string) => void;
}

export const ARHistoricalLayer = ({ data, visible, onNarrate }: ARHistoricalLayerProps) => {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!data || !visible) return null;

  const layer = data.timeLayers[activeIndex];
  if (!layer) return null;

  const goNext = () => setActiveIndex((i) => Math.min(i + 1, data.timeLayers.length - 1));
  const goPrev = () => setActiveIndex((i) => Math.max(i - 1, 0));

  return (
    <>
      {/* Time-warp visual overlay */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        key={layer.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Color tint based on era palette */}
        <div
          className="absolute inset-0 mix-blend-color opacity-20"
          style={{ backgroundColor: layer.modelHints.colorPalette?.[0] || "#8B7355" }}
        />
        {/* Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)]" />
        {/* Subtle grain for historical feel */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg viewBox=\"0 0 256 256\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cfilter id=\"n\"%3E%3CfeTurbulence type=\"fractalNoise\" baseFrequency=\"0.9\" numOctaves=\"4\" stitchTiles=\"stitch\"/%3E%3C/filter%3E%3Crect width=\"100%25\" height=\"100%25\" filter=\"url(%23n)\"/%3E%3C/svg%3E')" }}
        />
      </motion.div>

      {/* Era indicator - top center */}
      <motion.div
        className="absolute top-4 left-1/2 -translate-x-1/2 z-10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="bg-black/70 backdrop-blur-xl rounded-full px-4 py-2 border border-amber-500/30 flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-amber-300 text-sm font-bold">{layer.era}</span>
          <span className="text-white/40 text-xs">({layer.year})</span>
        </div>
      </motion.div>

      {/* Timeline scrubber */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
        <Button size="icon" variant="ghost" className="h-7 w-7 text-white hover:bg-white/10" onClick={goPrev} disabled={activeIndex === 0}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div className="flex gap-1.5">
          {data.timeLayers.map((_, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className={cn(
                "w-2 h-2 rounded-full transition-all",
                i === activeIndex ? "bg-amber-400 w-6" : "bg-white/30 hover:bg-white/50"
              )}
            />
          ))}
        </div>
        <Button size="icon" variant="ghost" className="h-7 w-7 text-white hover:bg-white/10" onClick={goNext} disabled={activeIndex === data.timeLayers.length - 1}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Info card - bottom */}
      <AnimatePresence mode="wait">
        <motion.div
          key={layer.id}
          className="absolute bottom-4 left-4 right-4 bg-black/80 backdrop-blur-xl rounded-xl border border-amber-500/20 p-4 z-10"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
        >
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="text-white font-bold text-sm">{layer.title}</h3>
              <p className="text-amber-300/70 text-xs">{layer.modelHints.style} · {layer.modelHints.materials}</p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-amber-400 hover:bg-amber-500/10"
              onClick={() => onNarrate(layer.narration)}
            >
              <Volume2 className="w-4 h-4" />
            </Button>
          </div>

          <p className="text-white/70 text-xs leading-relaxed mb-2">{layer.description}</p>
          <p className="text-white/50 text-[10px] italic mb-2">🔊 {layer.soundscape}</p>
          <p className="text-white/50 text-[10px]">🌤 {layer.atmosphere}</p>

          {layer.keyFigures.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2 mb-2">
              {layer.keyFigures.map((f) => (
                <span key={f} className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-medium">{f}</span>
              ))}
            </div>
          )}

          <div className="flex items-start gap-1.5 mt-2 bg-amber-500/10 rounded-lg p-2">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <p className="text-amber-200/80 text-[10px] leading-relaxed">{layer.funFact}</p>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
};
