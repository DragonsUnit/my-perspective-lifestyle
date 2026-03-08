import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, MicOff, X, Smile, Frown, Meh, Zap, Battery, BatteryLow,
  Coffee, Sunset, TreePine, Sparkles, Send, ChevronUp, Volume2, Bell,
  CloudRain, Shield, HeartPulse, MapPin, WifiOff, ThumbsUp, ThumbsDown,
  Brain,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";
import {
  saveMemory, saveVoiceEntry, getOfflineSuggestions,
  learnFromActivity, getCrossTripInsights,
  type OfflineSuggestion,
} from "@/lib/aeroLocalStore";

const moods = [
  { id: "energetic", label: "Energetic", emoji: "⚡", icon: Zap, color: "from-yellow-400 to-orange-500" },
  { id: "happy", label: "Happy", emoji: "😊", icon: Smile, color: "from-green-400 to-emerald-500" },
  { id: "relaxed", label: "Relaxed", emoji: "😌", icon: Sunset, color: "from-blue-400 to-cyan-500" },
  { id: "neutral", label: "Neutral", emoji: "😐", icon: Meh, color: "from-gray-400 to-slate-500" },
  { id: "tired", label: "Tired", emoji: "😴", icon: BatteryLow, color: "from-purple-400 to-indigo-500" },
  { id: "stressed", label: "Stressed", emoji: "😤", icon: Frown, color: "from-red-400 to-rose-500" },
];

interface AdaptedSuggestion {
  id: string;
  title: string;
  description: string;
  type: string;
  energyRequired: string;
  duration: string;
  whyThisFitsYou: string;
  icon: string;
}

interface CheckinResponse {
  response: string;
  quickSuggestion: string;
  moodEmoji: string;
  energyAdvice: string;
}

interface AdaptedResult {
  greeting: string;
  adaptedSuggestions: AdaptedSuggestion[];
  wellnessTip: string;
  encouragement: string;
}

const iconMap: Record<string, React.ElementType> = {
  coffee: Coffee, sunset: Sunset, walk: TreePine, spa: Sparkles,
  food: Coffee, music: Volume2, sleep: Battery, yoga: Sparkles,
  beach: Sunset, book: Coffee,
};

export const AeroCompanion = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<
    "idle" | "mood" | "energy" | "loading" | "response" | "suggestions" | "alerts" | "offline_suggestions" | "insights"
  >("idle");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [energyLevel, setEnergyLevel] = useState([5]);
  const [isListening, setIsListening] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [checkinResponse, setCheckinResponse] = useState<CheckinResponse | null>(null);
  const [adaptedResult, setAdaptedResult] = useState<AdaptedResult | null>(null);
  const [location, setLocation] = useState("");
  const [proactiveAlerts, setProactiveAlerts] = useState<any[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineSuggestions, setOfflineSuggestions] = useState<OfflineSuggestion[]>([]);
  const [crossTripInsights, setCrossTripInsights] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [visualPulse, setVisualPulse] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const { user } = useAuth();

  const speechSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  // Online/offline detection
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Load cross-trip insights
  useEffect(() => {
    getCrossTripInsights().then(setCrossTripInsights).catch(() => {});
  }, [isOpen]);

  const startListening = useCallback(() => {
    if (!speechSupported) return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join("");
      setVoiceText(transcript);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [speechSupported]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const speak = useCallback((text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(true);
      setVisualPulse("speaking");
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      utterance.onend = () => {
        setIsSpeaking(false);
        setVisualPulse(null);
      };
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  // Fetch proactive alerts
  const fetchProactiveAlerts = useCallback(async () => {
    if (!user || !isOnline) return;
    try {
      const { data: moodData } = await supabase
        .from("mood_checkins")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const latestMood = moodData?.[0];
      const { data, error } = await supabase.functions.invoke("ai-companion-alerts", {
        body: {
          action: "generate_alerts",
          context: {
            mood: latestMood?.mood || "neutral",
            energyLevel: latestMood?.energy_level || 5,
            location: (latestMood?.context as any)?.location || "",
            localTime: new Date().toLocaleTimeString(),
          },
        },
      });
      if (!error && data?.result?.alerts) {
        setProactiveAlerts(data.result.alerts);
        setAlertCount(data.result.alerts.filter((a: any) => a.priority === "high" || a.priority === "medium").length);
      }
    } catch { /* silent */ }
  }, [user, isOnline]);

  useEffect(() => {
    if (user && isOnline) {
      fetchProactiveAlerts();
      const interval = setInterval(fetchProactiveAlerts, 10 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [user, isOnline, fetchProactiveAlerts]);

  const handleMoodSelect = (moodId: string) => {
    setSelectedMood(moodId);
    setVisualPulse(moodId);
    setTimeout(() => setVisualPulse(null), 800);
    setStep("energy");
  };

  const handleSubmitCheckin = async () => {
    if (!selectedMood || !user) return;
    setStep("loading");

    // Save voice entry locally
    if (voiceText) {
      await saveVoiceEntry({ transcript: voiceText, duration: 0, mood: selectedMood });
    }

    // Save mood memory locally
    await saveMemory({
      type: "mood",
      content: `Feeling ${selectedMood} with energy ${energyLevel[0]}/10`,
      destination: location || undefined,
      metadata: { mood: selectedMood, energy: energyLevel[0], location },
    });

    if (isOnline) {
      try {
        await supabase.from("mood_checkins").insert({
          user_id: user.id,
          mood: selectedMood,
          energy_level: energyLevel[0],
          notes: voiceText || null,
          context: { location, timestamp: new Date().toISOString() },
        });

        const { data, error } = await supabase.functions.invoke("ai-mood-companion", {
          body: { action: "checkin_response", mood: selectedMood, energyLevel: energyLevel[0], location },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        setCheckinResponse(data.result);
        speak(data.result.response);
        setStep("response");

        const { data: sugData, error: sugError } = await supabase.functions.invoke("ai-mood-companion", {
          body: { action: "adapt_itinerary", mood: selectedMood, energyLevel: energyLevel[0], location },
        });
        if (!sugError && sugData?.result) {
          setAdaptedResult(sugData.result);
          setVisualPulse("suggestion-arrived");
          setTimeout(() => setVisualPulse(null), 1000);
        }
      } catch {
        // Fall back to offline
        await handleOfflineFallback();
      }
    } else {
      await handleOfflineFallback();
    }
  };

  const handleOfflineFallback = async () => {
    const suggestions = await getOfflineSuggestions({
      mood: selectedMood!,
      energyLevel: energyLevel[0],
      destination: location || undefined,
      timeOfDay: new Date().toTimeString().slice(0, 5),
    });
    setOfflineSuggestions(suggestions);

    const bestSuggestion = suggestions[0];
    if (bestSuggestion) {
      const offlineResponse = `I'm in offline mode, but I know you well! ${bestSuggestion.reason}`;
      speak(offlineResponse);
    }

    setStep("offline_suggestions");
  };

  const handleLikeSuggestion = async (suggestion: OfflineSuggestion, liked: boolean) => {
    await learnFromActivity({
      destination: location || "Unknown",
      tripId: `trip-${Date.now()}`,
      activityName: suggestion.title,
      category: suggestion.type,
      liked,
    });
    setVisualPulse(liked ? "liked" : "disliked");
    setTimeout(() => setVisualPulse(null), 600);
    toast.success(liked ? "Preference saved — I'll remember this!" : "Noted — I'll avoid this next time");
  };

  const resetCheckin = () => {
    setStep("idle");
    setSelectedMood(null);
    setEnergyLevel([5]);
    setVoiceText("");
    setCheckinResponse(null);
    setAdaptedResult(null);
    setOfflineSuggestions([]);
  };

  // Mood color map for visual pulse
  const moodColorMap: Record<string, string> = {
    energetic: "shadow-yellow-500/40",
    happy: "shadow-green-500/40",
    relaxed: "shadow-blue-500/40",
    neutral: "shadow-gray-500/40",
    tired: "shadow-purple-500/40",
    stressed: "shadow-red-500/40",
    speaking: "shadow-primary/50",
    "suggestion-arrived": "shadow-accent/50",
    liked: "shadow-green-500/50",
    disliked: "shadow-red-500/30",
  };

  return (
    <>
      {/* Floating FAB */}
      <motion.button
        onClick={() => { setIsOpen(!isOpen); if (!isOpen) setStep("idle"); }}
        className={cn(
          "fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center hover:scale-110 transition-all",
          visualPulse ? `shadow-2xl ${moodColorMap[visualPulse] || "shadow-primary/30"}` : "shadow-xl shadow-primary/30"
        )}
        whileTap={{ scale: 0.9 }}
        animate={{
          rotate: isOpen ? 45 : 0,
          scale: isSpeaking ? [1, 1.08, 1] : 1,
        }}
        transition={isSpeaking ? { repeat: Infinity, duration: 0.8 } : {}}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-primary-foreground" />
        ) : (
          <img src={logo} alt="Aero" className="w-8 h-8 rounded-full" />
        )}
        {!isOpen && alertCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 min-w-[20px] h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center shadow-md"
          >
            {alertCount}
          </motion.span>
        )}
        {!isOnline && !isOpen && (
          <div className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center">
            <WifiOff className="w-3 h-3 text-muted-foreground" />
          </div>
        )}
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className={cn(
              "fixed bottom-24 right-4 left-4 md:left-auto md:right-6 z-50 md:w-[360px] max-h-[520px] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col",
              visualPulse && `shadow-2xl ${moodColorMap[visualPulse] || ""}`
            )}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10 p-4 border-b border-border/50">
              <div className="flex items-center gap-3">
                <motion.div
                  className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center"
                  animate={isSpeaking ? { scale: [1, 1.1, 1] } : {}}
                  transition={isSpeaking ? { repeat: Infinity, duration: 0.6 } : {}}
                >
                  <img src={logo} alt="Aero" className="w-7 h-7 rounded-full" />
                </motion.div>
                <div className="flex-1">
                  <h3 className="font-display font-bold text-sm">Hey! How are you feeling?</h3>
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-muted-foreground">Your mood shapes your journey</p>
                    {!isOnline && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground flex items-center gap-1">
                        <WifiOff className="w-2.5 h-2.5" /> Offline
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              <AnimatePresence mode="wait">
                {/* Idle */}
                {step === "idle" && (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                    {/* Cross-trip insights */}
                    {crossTripInsights.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-primary/5 to-accent/5 border border-primary/10"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Brain className="w-3.5 h-3.5 text-primary" />
                          <p className="text-[10px] font-bold text-primary uppercase tracking-wider">I Remember</p>
                        </div>
                        <p className="text-xs text-foreground leading-relaxed">{crossTripInsights[0]}</p>
                      </motion.div>
                    )}

                    {/* Alerts */}
                    {proactiveAlerts.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Alerts</p>
                        {proactiveAlerts.slice(0, 2).map((alert: any, i: number) => {
                          const alertIcons: Record<string, React.ElementType> = {
                            "cloud-rain": CloudRain, "battery-low": BatteryLow, shield: Shield,
                            "heart-pulse": HeartPulse, "map-pin": MapPin, coffee: Coffee, sun: Sunset,
                          };
                          const AIco = alertIcons[alert.icon] || Bell;
                          return (
                            <motion.div
                              key={alert.id || i}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className={cn(
                                "p-2 rounded-xl border text-left",
                                alert.priority === "high" ? "bg-destructive/5 border-destructive/20" : "bg-muted/30 border-border/50"
                              )}
                            >
                              <div className="flex items-start gap-2">
                                <AIco className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">{alert.title}</p>
                                  <p className="text-[10px] text-muted-foreground line-clamp-2">{alert.message}</p>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}

                    <Button onClick={() => setStep("mood")} className="w-full bg-gradient-to-r from-primary to-accent text-primary-foreground rounded-xl h-11 text-sm font-semibold">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Check In with Aero
                    </Button>

                    {crossTripInsights.length > 1 && (
                      <button onClick={() => setStep("insights")} className="w-full text-[11px] text-primary hover:underline">
                        View all {crossTripInsights.length} learned insights →
                      </button>
                    )}
                  </motion.div>
                )}

                {/* Cross-trip insights view */}
                {step === "insights" && (
                  <motion.div key="insights" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Brain className="w-4 h-4 text-primary" />
                      <p className="text-sm font-semibold">What I've Learned About You</p>
                    </div>
                    {crossTripInsights.map((insight, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="p-3 rounded-xl bg-muted/30 border border-border/50"
                      >
                        <p className="text-xs leading-relaxed">{insight}</p>
                      </motion.div>
                    ))}
                    {crossTripInsights.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        I'll learn your preferences as you travel! Complete check-ins and rate suggestions to teach me.
                      </p>
                    )}
                    <Button onClick={() => setStep("idle")} variant="outline" className="w-full rounded-xl text-xs">
                      Back
                    </Button>
                  </motion.div>
                )}

                {/* Mood Selection */}
                {step === "mood" && (
                  <motion.div key="mood" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
                    <p className="text-sm font-medium text-center">How are you feeling right now?</p>
                    <div className="grid grid-cols-3 gap-2">
                      {moods.map((mood) => (
                        <motion.button
                          key={mood.id}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleMoodSelect(mood.id)}
                          className={cn(
                            "p-3 rounded-xl border transition-all text-center",
                            selectedMood === mood.id
                              ? `bg-gradient-to-br ${mood.color} text-white border-transparent shadow-lg`
                              : "bg-muted/30 border-border hover:border-primary/30"
                          )}
                        >
                          <span className="text-2xl">{mood.emoji}</span>
                          <p className="text-[10px] font-medium mt-1">{mood.label}</p>
                        </motion.button>
                      ))}
                    </div>
                    {speechSupported && (
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={isListening ? stopListening : startListening}
                          className={cn(
                            "w-9 h-9 rounded-full flex items-center justify-center transition-all",
                            isListening ? "bg-destructive text-destructive-foreground animate-pulse" : "bg-muted hover:bg-muted/80"
                          )}
                        >
                          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>
                        <p className="text-xs text-muted-foreground flex-1">
                          {isListening ? "Listening..." : voiceText || "Or tell me how you feel..."}
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Energy Level */}
                {step === "energy" && (
                  <motion.div key="energy" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                    <div className="text-center">
                      <motion.span
                        className="text-3xl inline-block"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", damping: 10 }}
                      >
                        {moods.find(m => m.id === selectedMood)?.emoji}
                      </motion.span>
                      <p className="text-sm font-medium mt-2">What's your energy level?</p>
                    </div>
                    <div className="px-2 space-y-2">
                      <Slider value={energyLevel} onValueChange={setEnergyLevel} min={1} max={10} step={1} className="w-full" />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>🔋 Low</span>
                        <span className="font-bold text-foreground text-lg">{energyLevel[0]}/10</span>
                        <span>⚡ High</span>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder="Your location (optional)"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-muted/50 border border-border text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <Button onClick={handleSubmitCheckin} className="w-full rounded-xl h-11 bg-gradient-to-r from-primary to-accent text-primary-foreground">
                      <Send className="w-4 h-4 mr-2" />
                      {isOnline ? "Get Personalized Suggestions" : "Get Offline Suggestions"}
                    </Button>
                  </motion.div>
                )}

                {/* Loading */}
                {step === "loading" && (
                  <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center py-8 space-y-4">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="w-12 h-12 rounded-full border-3 border-primary/20 border-t-primary"
                    />
                    <p className="text-sm text-muted-foreground">
                      {isOnline ? "Aero is thinking about you..." : "Checking local memories..."}
                    </p>
                  </motion.div>
                )}

                {/* Online AI Response */}
                {step === "response" && checkinResponse && (
                  <motion.div key="response" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                    <motion.div
                      className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-xl p-3 border border-primary/10"
                      initial={{ scale: 0.95 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", damping: 15 }}
                    >
                      <div className="flex items-start gap-2">
                        <motion.span
                          className="text-2xl"
                          initial={{ rotate: -20 }}
                          animate={{ rotate: 0 }}
                        >
                          {checkinResponse.moodEmoji}
                        </motion.span>
                        <p className="text-sm leading-relaxed">{checkinResponse.response}</p>
                      </div>
                    </motion.div>

                    <motion.div
                      className="bg-muted/30 rounded-xl p-3 border border-border/50"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <p className="text-xs font-semibold text-muted-foreground mb-1">💡 Quick Suggestion</p>
                      <p className="text-sm">{checkinResponse.quickSuggestion}</p>
                    </motion.div>

                    <motion.div
                      className="bg-muted/30 rounded-xl p-3 border border-border/50"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.35 }}
                    >
                      <p className="text-xs font-semibold text-muted-foreground mb-1">🔋 Energy Tip</p>
                      <p className="text-sm">{checkinResponse.energyAdvice}</p>
                    </motion.div>

                    {adaptedResult && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                        <Button onClick={() => setStep("suggestions")} variant="outline" className="w-full rounded-xl">
                          <ChevronUp className="w-4 h-4 mr-2" />
                          View Adapted Activities ({adaptedResult.adaptedSuggestions?.length || 0})
                        </Button>
                      </motion.div>
                    )}

                    <Button onClick={resetCheckin} variant="ghost" className="w-full text-xs">
                      Check in again
                    </Button>
                  </motion.div>
                )}

                {/* Offline Suggestions */}
                {step === "offline_suggestions" && (
                  <motion.div key="offline" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                    <div className="flex items-center gap-2 px-1">
                      <WifiOff className="w-3.5 h-3.5 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">Offline — using your learned preferences</p>
                    </div>

                    {offlineSuggestions.map((sug, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-muted/30 rounded-xl p-3 border border-border/50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold">{sug.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{sug.description}</p>
                            <p className="text-[10px] text-primary/80 mt-1 italic">{sug.reason}</p>
                            <div className="flex items-center gap-1 mt-1">
                              <div className="h-1 flex-1 rounded-full bg-muted overflow-hidden">
                                <motion.div
                                  className="h-full bg-primary rounded-full"
                                  initial={{ width: 0 }}
                                  animate={{ width: `${sug.confidence * 100}%` }}
                                  transition={{ delay: i * 0.1 + 0.3, duration: 0.5 }}
                                />
                              </div>
                              <span className="text-[9px] text-muted-foreground">{Math.round(sug.confidence * 100)}%</span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              onClick={() => handleLikeSuggestion(sug, true)}
                              className="w-7 h-7 rounded-lg bg-green-500/10 hover:bg-green-500/20 flex items-center justify-center transition-colors"
                            >
                              <ThumbsUp className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                            </button>
                            <button
                              onClick={() => handleLikeSuggestion(sug, false)}
                              className="w-7 h-7 rounded-lg bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center transition-colors"
                            >
                              <ThumbsDown className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}

                    {offlineSuggestions.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        No learned preferences yet. I'll get smarter with each trip!
                      </p>
                    )}

                    <Button onClick={resetCheckin} variant="ghost" className="w-full text-xs">
                      New check-in
                    </Button>
                  </motion.div>
                )}

                {/* Online Suggestions with learning */}
                {step === "suggestions" && adaptedResult && (
                  <motion.div key="suggestions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                    <p className="text-sm leading-relaxed text-muted-foreground">{adaptedResult.greeting}</p>

                    <div className="space-y-2">
                      {adaptedResult.adaptedSuggestions?.map((sug, i) => {
                        const SugIcon = iconMap[sug.icon] || Sparkles;
                        return (
                          <motion.div
                            key={sug.id || i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.08 }}
                            className="bg-muted/30 rounded-xl p-3 border border-border/50 hover:border-primary/20 transition-colors"
                          >
                            <div className="flex items-start gap-2">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                <SugIcon className="w-4 h-4 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold truncate">{sug.title}</p>
                                  <span className={cn(
                                    "text-[9px] font-bold px-1.5 py-0.5 rounded-full",
                                    sug.energyRequired === "low" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                                    sug.energyRequired === "high" ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" :
                                    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                                  )}>
                                    {sug.energyRequired}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">{sug.description}</p>
                                <p className="text-[10px] text-primary/80 mt-1 italic">{sug.whyThisFitsYou}</p>
                                <div className="flex items-center justify-between mt-1.5">
                                  <p className="text-[10px] text-muted-foreground">⏱ {sug.duration}</p>
                                  <div className="flex gap-1">
                                    <button
                                      onClick={() => handleLikeSuggestion(
                                        { title: sug.title, description: sug.description, reason: sug.whyThisFitsYou, confidence: 0.7, type: sug.type },
                                        true
                                      )}
                                      className="w-6 h-6 rounded-md bg-green-500/10 hover:bg-green-500/20 flex items-center justify-center transition-colors"
                                    >
                                      <ThumbsUp className="w-3 h-3 text-green-600 dark:text-green-400" />
                                    </button>
                                    <button
                                      onClick={() => handleLikeSuggestion(
                                        { title: sug.title, description: sug.description, reason: sug.whyThisFitsYou, confidence: 0.7, type: sug.type },
                                        false
                                      )}
                                      className="w-6 h-6 rounded-md bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center transition-colors"
                                    >
                                      <ThumbsDown className="w-3 h-3 text-red-600 dark:text-red-400" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {adaptedResult.wellnessTip && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="bg-gradient-to-br from-green-500/5 to-emerald-500/5 rounded-xl p-3 border border-green-500/10"
                      >
                        <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-1">🌿 Wellness Tip</p>
                        <p className="text-xs">{adaptedResult.wellnessTip}</p>
                      </motion.div>
                    )}

                    <div className="flex gap-2">
                      <Button onClick={() => setStep("response")} variant="outline" className="flex-1 rounded-xl text-xs">Back</Button>
                      <Button onClick={resetCheckin} variant="ghost" className="flex-1 text-xs">New check-in</Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
