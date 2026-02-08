import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Star, MapPin, Clock, DollarSign, Sparkles, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { MapDiscovery } from "@/hooks/useMapbox";

const typeIcons: Record<string, string> = {
  attraction: "🏛️",
  restaurant: "🍽️",
  hidden_gem: "💎",
  photo_spot: "📸",
  event: "🎉",
  business: "🏪",
};

const typeColors: Record<string, string> = {
  attraction: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  restaurant: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
  hidden_gem: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  photo_spot: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
  event: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
  business: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

interface MapDiscoveryPanelProps {
  discoveries: MapDiscovery[];
  localTip: string;
  loading: boolean;
  onSearch: (location: string, interests: string[]) => void;
  onSelectDiscovery: (discovery: MapDiscovery) => void;
  selectedId: string | null;
  onClose: () => void;
}

const interestOptions = ["History", "Food", "Art", "Nature", "Nightlife", "Shopping", "Photography", "Adventure"];

export const MapDiscoveryPanel = ({
  discoveries,
  localTip,
  loading,
  onSearch,
  onSelectDiscovery,
  selectedId,
  onClose,
}: MapDiscoveryPanelProps) => {
  const [searchLocation, setSearchLocation] = useState("");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleSearch = () => {
    if (searchLocation.trim()) {
      onSearch(searchLocation, selectedInterests);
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
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="font-display font-bold text-foreground">Discover</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="p-4 space-y-3 border-b border-border/50">
        <div className="flex gap-2">
          <Input
            placeholder="Search a location..."
            value={searchLocation}
            onChange={(e) => setSearchLocation(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1"
          />
          <Button onClick={handleSearch} disabled={loading} size="icon">
            <Search className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {interestOptions.map((interest) => (
            <Badge
              key={interest}
              variant={selectedInterests.includes(interest) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleInterest(interest)}
            >
              {interest}
            </Badge>
          ))}
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          {loading && (
            <div className="flex flex-col items-center gap-3 py-12">
              <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <p className="text-sm text-muted-foreground">AI is exploring...</p>
            </div>
          )}

          {!loading && localTip && (
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
              <p className="text-xs font-semibold text-primary mb-1">💡 Local Tip</p>
              <p className="text-xs text-foreground/80">{localTip}</p>
            </div>
          )}

          {!loading &&
            discoveries.map((d) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "p-3 rounded-xl border cursor-pointer transition-all",
                  selectedId === d.id
                    ? "border-primary bg-primary/5 shadow-md"
                    : "border-border/50 hover:border-primary/30 hover:bg-muted/50"
                )}
                onClick={() => onSelectDiscovery(d)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{typeIcons[d.type] || "📍"}</span>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{d.name}</h4>
                      <Badge variant="secondary" className={cn("text-[10px] mt-0.5", typeColors[d.type])}>
                        {d.type.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                    {d.rating}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{d.description}</p>
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {d.distance}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {d.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-3 h-3" /> {d.priceLevel}
                  </span>
                  <span className="ml-auto font-semibold text-primary">{d.matchScore}% match</span>
                </div>
              </motion.div>
            ))}

          {!loading && discoveries.length === 0 && (
            <div className="text-center py-12">
              <Search className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Search a location to discover places</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
};
