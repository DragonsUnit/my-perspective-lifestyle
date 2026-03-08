import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Music, Volume2, Play, Pause, Loader2, Waves, Wind, CloudRain,
  TreePine, Bird, Coffee, Plane, Train, Moon, Sun, Sparkles, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type SoundCategory = "ambient" | "music" | "custom";

interface Preset {
  id: string;
  label: string;
  icon: React.ElementType;
  prompt: string;
  type: "sfx" | "music";
  duration: number;
  color: string;
  description: string;
}

const presets: Preset[] = [
  {
    id: "ocean",
    label: "Ocean Waves",
    icon: Waves,
    prompt: "Calm ocean waves gently lapping against a sandy tropical beach, distant seagulls, peaceful and relaxing ambient soundscape",
    type: "sfx",
    duration: 15,
    color: "from-cyan-500 to-blue-600",
    description: "Sri Lankan coastline vibes",
  },
  {
    id: "rain",
    label: "Tropical Rain",
    icon: CloudRain,
    prompt: "Gentle tropical rainfall on large leaves, distant thunder, calming rain ambiance for relaxation and sleep",
    type: "sfx",
    duration: 15,
    color: "from-slate-500 to-blue-500",
    description: "Monsoon meditation",
  },
  {
    id: "forest",
    label: "Forest Calm",
    icon: TreePine,
    prompt: "Peaceful forest ambiance with gentle wind through trees, rustling leaves, distant bird songs, calming nature sounds",
    type: "sfx",
    duration: 15,
    color: "from-green-500 to-emerald-600",
    description: "Sinharaja-inspired serenity",
  },
  {
    id: "birds",
    label: "Morning Birds",
    icon: Bird,
    prompt: "Beautiful morning birdsong in a tropical garden, peaceful dawn chorus with diverse exotic bird calls, gentle ambient background",
    type: "sfx",
    duration: 12,
    color: "from-yellow-500 to-amber-500",
    description: "Wake up refreshed",
  },
  {
    id: "wind",
    label: "Hilltop Breeze",
    icon: Wind,
    prompt: "Gentle mountain wind blowing across hilltop tea plantations, peaceful high-altitude breeze, relaxing ambient",
    type: "sfx",
    duration: 12,
    color: "from-teal-400 to-cyan-500",
    description: "Ella highlands wind",
  },
  {
    id: "cafe",
    label: "Café Ambiance",
    icon: Coffee,
    prompt: "Cozy café ambiance with soft background chatter, clinking cups, gentle coffee machine hum, warm and productive atmosphere",
    type: "sfx",
    duration: 15,
    color: "from-amber-600 to-orange-500",
    description: "Colombo café focus",
  },
  {
    id: "calm-lofi",
    label: "Calm Lo-fi",
    icon: Music,
    prompt: "Calm lo-fi hip hop beat, relaxing study music with soft piano chords, gentle vinyl crackle, warm bass, perfect for focus and travel",
    type: "music",
    duration: 30,
    color: "from-purple-500 to-indigo-600",
    description: "Focus & flow beats",
  },
  {
    id: "ambient-meditation",
    label: "Meditation",
    icon: Moon,
    prompt: "Deep ambient meditation music, ethereal pads, singing bowls, gentle drone, deeply calming and spiritual, perfect for mindfulness",
    type: "music",
    duration: 30,
    color: "from-indigo-600 to-purple-700",
    description: "Deep mindfulness",
  },
  {
    id: "sunrise-acoustic",
    label: "Sunrise Guitar",
    icon: Sun,
    prompt: "Gentle acoustic guitar melody, warm and uplifting morning music, soft fingerpicking with subtle reverb, hopeful and peaceful",
    type: "music",
    duration: 30,
    color: "from-orange-400 to-rose-500",
    description: "Golden hour vibes",
  },
  {
    id: "train-journey",
    label: "Train Rhythm",
    icon: Train,
    prompt: "Rhythmic train on tracks sound, gentle swaying motion, distant landscape passing, calming repetitive travel rhythm",
    type: "sfx",
    duration: 15,
    color: "from-zinc-500 to-slate-600",
    description: "Scenic rail journey",
  },
  {
    id: "flight-white",
    label: "Flight Noise",
    icon: Plane,
    prompt: "Airplane cabin white noise, steady aircraft engine hum, gentle air conditioning, calming flight ambiance for sleep and focus",
    type: "sfx",
    duration: 15,
    color: "from-sky-400 to-blue-500",
    description: "Block out the cabin",
  },
  {
    id: "spa-zen",
    label: "Spa Zen",
    icon: Sparkles,
    prompt: "Tranquil spa music with flowing water, gentle chimes, soft flute melody, peaceful zen ambiance for deep relaxation and wellness",
    type: "music",
    duration: 30,
    color: "from-rose-400 to-pink-500",
    description: "Ayurvedic retreat",
  },
];

const categories: { id: SoundCategory; label: string; icon: React.ElementType }[] = [
  { id: "ambient", label: "Ambient", icon: Waves },
  { id: "music", label: "Music", icon: Music },
  { id: "custom", label: "Custom", icon: Sparkles },
];

const Soundscapes = () => {
  const [category, setCategory] = useState<SoundCategory>("ambient");
  const [loading, setLoading] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [volume, setVolume] = useState(75);
  const [customPrompt, setCustomPrompt] = useState("");
  const [customType, setCustomType] = useState<"sfx" | "music">("sfx");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const filteredPresets = presets.filter((p) =>
    category === "ambient" ? p.type === "sfx" : category === "music" ? p.type === "music" : false
  );

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setPlaying(null);
  }, []);

  const generateAndPlay = useCallback(
    async (id: string, prompt: string, type: "sfx" | "music", duration: number) => {
      if (playing === id) {
        stopAudio();
        return;
      }

      stopAudio();
      setLoading(id);

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/elevenlabs-soundscape`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: JSON.stringify({ type: type === "sfx" ? "sfx" : "music", prompt, duration }),
          }
        );

        if (!response.ok) throw new Error("Generation failed");

        const data = await response.json();
        if (data.error) throw new Error(data.error);

        const audioUrl = `data:audio/mpeg;base64,${data.audioContent}`;
        const audio = new Audio(audioUrl);
        audio.volume = volume / 100;
        audio.loop = true;
        audioRef.current = audio;

        audio.addEventListener("ended", () => setPlaying(null));
        await audio.play();
        setPlaying(id);
        toast.success("Now playing — relax and enjoy 🎧");
      } catch (e: any) {
        toast.error(e.message || "Failed to generate soundscape");
      } finally {
        setLoading(null);
      }
    },
    [playing, stopAudio, volume]
  );

  const handleCustomGenerate = () => {
    if (!customPrompt.trim()) {
      toast.error("Describe the soundscape you want");
      return;
    }
    generateAndPlay("custom", customPrompt, customType, customType === "music" ? 30 : 15);
  };

  // Update volume on playing audio
  const handleVolumeChange = (val: number[]) => {
    setVolume(val[0]);
    if (audioRef.current) audioRef.current.volume = val[0] / 100;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Music className="w-6 h-6 text-primary" />
            Calm Soundscapes
          </h1>
          <p className="text-muted-foreground text-sm">
            AI-generated ambient sounds & music to match your travel mood
          </p>
        </div>
        {playing && (
          <Button variant="outline" size="sm" onClick={stopAudio} className="gap-1.5">
            <Pause className="w-3.5 h-3.5" />
            Stop
          </Button>
        )}
      </div>

      {/* Category tabs + volume */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex gap-1.5 bg-muted/50 p-1 rounded-xl">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-all",
                category === c.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <c.icon className="w-3.5 h-3.5" />
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <Volume2 className="w-4 h-4 text-muted-foreground" />
          <Slider
            value={[volume]}
            onValueChange={handleVolumeChange}
            max={100}
            step={1}
            className="w-28"
          />
          <span className="text-xs text-muted-foreground w-8">{volume}%</span>
        </div>
      </div>

      {/* Now Playing indicator */}
      <AnimatePresence>
        {playing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 p-3 rounded-xl bg-primary/10 border border-primary/20"
          >
            <div className="flex gap-0.5 items-end h-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <motion.div
                  key={i}
                  className="w-1 bg-primary rounded-full"
                  animate={{ height: [4, 12 + Math.random() * 4, 6, 16, 4] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </div>
            <span className="text-sm font-medium text-foreground">
              Now playing: {playing === "custom" ? "Custom" : presets.find((p) => p.id === playing)?.label}
            </span>
            <Badge variant="outline" className="text-[10px] ml-auto">Looping</Badge>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preset Grid */}
      {category !== "custom" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredPresets.map((preset) => {
            const isPlaying = playing === preset.id;
            const isLoading = loading === preset.id;

            return (
              <motion.div
                key={preset.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  className={cn(
                    "cursor-pointer transition-all border-2 overflow-hidden",
                    isPlaying
                      ? "border-primary shadow-lg shadow-primary/20"
                      : "border-transparent hover:border-primary/30"
                  )}
                  onClick={() =>
                    !isLoading &&
                    generateAndPlay(preset.id, preset.prompt, preset.type, preset.duration)
                  }
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-gradient-to-br",
                          preset.color
                        )}
                      >
                        {isLoading ? (
                          <Loader2 className="w-5 h-5 text-white animate-spin" />
                        ) : isPlaying ? (
                          <Pause className="w-5 h-5 text-white" />
                        ) : (
                          <preset.icon className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-foreground truncate">
                            {preset.label}
                          </h3>
                          <Badge variant="secondary" className="text-[9px] shrink-0">
                            {preset.type === "music" ? "Music" : "Ambient"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {preset.description}
                        </p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          ~{preset.duration}s • AI generated
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Custom generation */}
      {category === "custom" && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-1">Create Your Soundscape</h3>
              <p className="text-sm text-muted-foreground">
                Describe the sounds you want — be specific for best results
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setCustomType("sfx")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                  customType === "sfx"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                Ambient Sound
              </button>
              <button
                onClick={() => setCustomType("music")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                  customType === "music"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                Music
              </button>
            </div>

            <Input
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={
                customType === "music"
                  ? 'e.g. "Gentle acoustic guitar with soft rain in the background, peaceful and warm"'
                  : 'e.g. "Evening crickets near a lake with gentle water ripples and distant temple bells"'
              }
              className="h-11"
              onKeyDown={(e) => e.key === "Enter" && handleCustomGenerate()}
            />

            <div className="flex gap-2">
              <Button
                onClick={handleCustomGenerate}
                disabled={loading === "custom" || !customPrompt.trim()}
                className="gap-1.5"
              >
                {loading === "custom" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                Generate & Play
              </Button>
              {playing === "custom" && (
                <Button variant="outline" onClick={stopAudio} className="gap-1.5">
                  <Pause className="w-4 h-4" />
                  Stop
                </Button>
              )}
            </div>

            <div className="pt-2 border-t border-border">
              <p className="text-[11px] text-muted-foreground font-medium mb-2">Quick ideas:</p>
              <div className="flex gap-2 flex-wrap">
                {[
                  "Galle Fort evening with distant waves and street music",
                  "Kandy temple drumming with jungle ambiance",
                  "Tuk-tuk ride through Colombo streets at sunset",
                  "Peaceful paddy field with wind and distant chanting",
                ].map((idea) => (
                  <button
                    key={idea}
                    onClick={() => setCustomPrompt(idea)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Wellness tip */}
      <Card className="bg-muted/30 border-dashed">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Music className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">Travel Wellness Tip</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Listening to calming ambient sounds for just 10 minutes can reduce cortisol levels by up to 25%.
              Use soundscapes during transit to arrive at your destination refreshed and centered.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Soundscapes;
