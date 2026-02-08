import { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { Headphones, Search, X, Play, Pause, SkipForward, SkipBack, Volume2, Camera, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { TourStop } from "@/hooks/useMapbox";

interface TourData {
  tourName: string;
  duration: string;
  distance: string;
  theme: string;
  stops: TourStop[];
  introduction: string;
  conclusion: string;
}

interface VoiceTourPanelProps {
  tourData: TourData | null;
  loading: boolean;
  onSearch: (location: string, interests: string[]) => void;
  onSelectStop: (stop: TourStop) => void;
  activeStopId: string | null;
  onClose: () => void;
}

export const VoiceTourPanel = ({ tourData, loading, onSearch, onSelectStop, activeStopId, onClose }: VoiceTourPanelProps) => {
  const [location, setLocation] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStopIndex, setCurrentStopIndex] = useState(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const speak = useCallback((text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.onend = () => setIsPlaying(false);
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  }, []);

  const togglePlay = () => {
    if (!tourData) return;
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      const stop = tourData.stops[currentStopIndex];
      if (stop) {
        speak(stop.narration);
        onSelectStop(stop);
      }
    }
  };

  const nextStop = () => {
    if (!tourData) return;
    window.speechSynthesis.cancel();
    const next = Math.min(currentStopIndex + 1, tourData.stops.length - 1);
    setCurrentStopIndex(next);
    const stop = tourData.stops[next];
    if (stop) {
      speak(stop.narration);
      onSelectStop(stop);
    }
  };

  const prevStop = () => {
    if (!tourData) return;
    window.speechSynthesis.cancel();
    const prev = Math.max(currentStopIndex - 1, 0);
    setCurrentStopIndex(prev);
    const stop = tourData.stops[prev];
    if (stop) {
      speak(stop.narration);
      onSelectStop(stop);
    }
  };

  const goToStop = (index: number) => {
    if (!tourData) return;
    window.speechSynthesis.cancel();
    setCurrentStopIndex(index);
    const stop = tourData.stops[index];
    if (stop) {
      speak(stop.narration);
      onSelectStop(stop);
    }
  };

  const handleSearch = () => {
    if (location.trim()) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setCurrentStopIndex(0);
      onSearch(location, []);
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
          <Headphones className="w-5 h-5 text-primary" />
          <h3 className="font-display font-bold text-foreground">Voice Tour</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="p-4 border-b border-border/50">
        <div className="flex gap-2">
          <Input
            placeholder="Create tour for..."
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
              <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <p className="text-sm text-muted-foreground">Creating your tour...</p>
            </div>
          )}

          {!loading && tourData && (
            <>
              <div className="text-center p-4 rounded-xl gradient-primary text-primary-foreground">
                <h4 className="font-display font-bold text-lg">{tourData.tourName}</h4>
                <p className="text-xs opacity-80 mt-1">{tourData.theme}</p>
                <div className="flex justify-center gap-4 mt-2 text-xs opacity-70">
                  <span>{tourData.duration}</span>
                  <span>{tourData.distance}</span>
                  <span>{tourData.stops.length} stops</span>
                </div>
              </div>

              {/* Player Controls */}
              <div className="flex items-center justify-center gap-4 p-3 rounded-xl bg-muted/50">
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={prevStop} disabled={currentStopIndex === 0}>
                  <SkipBack className="w-4 h-4" />
                </Button>
                <Button size="icon" className="h-12 w-12 rounded-full" onClick={togglePlay}>
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={nextStop} disabled={currentStopIndex === tourData.stops.length - 1}>
                  <SkipForward className="w-4 h-4" />
                </Button>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Stop {currentStopIndex + 1} of {tourData.stops.length}
              </p>

              {/* Stops */}
              {tourData.stops.map((stop, i) => (
                <motion.div
                  key={stop.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={cn(
                    "p-3 rounded-xl border cursor-pointer transition-all",
                    activeStopId === stop.id || currentStopIndex === i
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-border/50 hover:border-primary/30 hover:bg-muted/50"
                  )}
                  onClick={() => goToStop(i)}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">{stop.name}</h4>
                    {currentStopIndex === i && isPlaying && (
                      <Volume2 className="w-4 h-4 text-primary animate-pulse ml-auto" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{stop.narration}</p>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {stop.duration}</span>
                    {stop.photoTip && (
                      <span className="flex items-center gap-1 text-pink-500"><Camera className="w-3 h-3" /> Photo spot</span>
                    )}
                  </div>
                  {stop.funFact && (
                    <p className="text-[10px] text-primary/80 mt-1.5 italic">💡 {stop.funFact}</p>
                  )}
                </motion.div>
              ))}
            </>
          )}

          {!loading && !tourData && (
            <div className="text-center py-12">
              <Headphones className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Enter a location to generate a voice tour</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
};
