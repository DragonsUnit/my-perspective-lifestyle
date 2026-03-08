import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Scan, History, Navigation, Bot, Loader2, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { ARCameraView } from "@/components/ar/ARCameraView";
import { ARMarkerOverlay, type ARMarker } from "@/components/ar/ARMarkerOverlay";
import { ARNavigationOverlay } from "@/components/ar/ARNavigationOverlay";
import { ARHistoricalLayer } from "@/components/ar/ARHistoricalLayer";
import { ARCompanionAvatar } from "@/components/ar/ARCompanionAvatar";

type ARMode = "scan" | "history" | "navigate" | "companion";

const modes = [
  { id: "scan" as ARMode, icon: Scan, label: "Scan", desc: "Discover hidden gems" },
  { id: "history" as ARMode, icon: History, label: "Time Layers", desc: "Historical reconstruction" },
  { id: "navigate" as ARMode, icon: Navigation, label: "AR Nav", desc: "Guided navigation" },
  { id: "companion" as ARMode, icon: Bot, label: "Aero", desc: "AI companion" },
];

const ARExperience = () => {
  const [mode, setMode] = useState<ARMode>("scan");
  const [location, setLocation] = useState("Paris, France");
  const [landmark, setLandmark] = useState("Eiffel Tower");
  const [loading, setLoading] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [mood] = useState("curious");
  const [energy] = useState(7);

  // AR data states
  const [markers, setMarkers] = useState<ARMarker[]>([]);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [navigation, setNavigation] = useState<any>(null);
  const [showNav, setShowNav] = useState(false);
  const [historicalData, setHistoricalData] = useState<any>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [companionData, setCompanionData] = useState<any>(null);
  const [showCompanion, setShowCompanion] = useState(true);

  const speak = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.pitch = 1.05;
    window.speechSynthesis.speak(u);
  }, []);

  const callAR = useCallback(async (action: string, params: Record<string, any> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-ar-experience", {
        body: { action, location, mood, energyLevel: energy, landmark, interests: ["culture", "nature", "history"], ...params },
      });
      if (error) throw error;
      return data?.result;
    } catch (e: any) {
      toast.error(e.message || "AR request failed");
      return null;
    } finally {
      setLoading(false);
    }
  }, [location, mood, energy, landmark]);

  const handleScan = async () => {
    const result = await callAR("scan_surroundings");
    if (result) {
      setMarkers(result.markers || []);
      setNavigation(result.navigationPath || null);
      setShowNav(true);
      toast.success(`Found ${result.markers?.length || 0} spots nearby`);
    }
  };

  const handleHistorical = async () => {
    const result = await callAR("historical_layer");
    if (result) {
      setHistoricalData(result);
      setShowHistory(true);
      speak(result.transitionNarration || "Traveling through time...");
    }
  };

  const handleCompanion = async (voiceCommand?: string) => {
    const result = await callAR("companion_response", voiceCommand ? { landmark: voiceCommand } : {});
    if (result) {
      setCompanionData(result);
      if (voiceCommand) speak(result.voiceResponse);
    }
  };

  const handleModeChange = (m: ARMode) => {
    setMode(m);
    setShowHistory(m === "history");
    setShowNav(m === "navigate" && !!navigation);
    if (m === "companion") handleCompanion();
  };

  const handleAddToItinerary = (marker: ARMarker) => {
    toast.success(`"${marker.name}" added to your itinerary!`);
    setSelectedMarkerId(null);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Scan className="w-6 h-6 text-primary" />
            AR Experience
          </h1>
          <p className="text-muted-foreground text-sm">Point, discover, and explore through augmented reality</p>
        </div>
      </div>

      {/* Location & landmark input */}
      <div className="flex gap-2 flex-wrap">
        <div className="flex-1 min-w-[200px] flex gap-2">
          <div className="relative flex-1">
            <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location..."
              className="pl-9 h-9"
            />
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Landmark..."
              className="pl-9 h-9"
            />
          </div>
        </div>
        <Button
          onClick={() => {
            if (mode === "scan") handleScan();
            else if (mode === "history") handleHistorical();
            else if (mode === "navigate") handleScan();
            else handleCompanion();
          }}
          disabled={loading}
          className="h-9"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Scan className="w-4 h-4 mr-1" />}
          {mode === "scan" ? "Scan Area" : mode === "history" ? "Load Time Layers" : mode === "navigate" ? "Find Route" : "Ask Aero"}
        </Button>
      </div>

      {/* Mode tabs */}
      <div className="flex gap-1.5 bg-muted/50 p-1 rounded-xl">
        {modes.map((m) => (
          <button
            key={m.id}
            onClick={() => handleModeChange(m.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all",
              mode === m.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <m.icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{m.label}</span>
          </button>
        ))}
      </div>

      {/* AR Viewport */}
      <ARCameraView
        fullscreen={fullscreen}
        onToggleFullscreen={() => setFullscreen(!fullscreen)}
      >
        {/* Markers from scan mode */}
        <AnimatePresence>
          {mode === "scan" && markers.length > 0 && (
            <ARMarkerOverlay
              markers={markers}
              selectedId={selectedMarkerId}
              onSelect={(m) => setSelectedMarkerId(m.id === selectedMarkerId ? null : m.id)}
              onAddToItinerary={handleAddToItinerary}
              onNarrate={(m) => speak(m.narration)}
            />
          )}
        </AnimatePresence>

        {/* Navigation arrows */}
        <ARNavigationOverlay navigation={navigation} visible={mode === "navigate" && showNav} />

        {/* Historical time-layers */}
        <ARHistoricalLayer data={historicalData} visible={mode === "history" && showHistory} onNarrate={speak} />

        {/* Companion avatar */}
        <ARCompanionAvatar
          data={companionData}
          visible={showCompanion}
          onSpeak={speak}
          onVoiceCommand={(cmd) => handleCompanion(cmd)}
          loading={loading && mode === "companion"}
        />

        {/* Loading overlay */}
        {loading && (
          <motion.div
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px] flex items-center justify-center z-30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="bg-black/60 backdrop-blur-sm rounded-xl px-6 py-4 flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
              <span className="text-white text-sm font-medium">
                {mode === "history" ? "Reconstructing timeline..." : mode === "scan" ? "Scanning surroundings..." : "Processing..."}
              </span>
            </div>
          </motion.div>
        )}
      </ARCameraView>

      {/* Quick info badges */}
      {markers.length > 0 && mode === "scan" && (
        <div className="flex gap-2 flex-wrap">
          <Badge variant="outline" className="text-xs">{markers.length} spots found</Badge>
          {markers.filter(m => m.moodCompatibility > 70).length > 0 && (
            <Badge variant="outline" className="text-xs text-primary border-primary/30">
              {markers.filter(m => m.moodCompatibility > 70).length} mood-matched
            </Badge>
          )}
        </div>
      )}
    </div>
  );
};

export default ARExperience;
