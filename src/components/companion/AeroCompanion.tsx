import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, MicOff, X, Smile, Frown, Meh, Zap, Battery, BatteryLow,
  Coffee, Sunset, TreePine, Sparkles, Send, ChevronUp, Volume2, Bell,
  CloudRain, Shield, HeartPulse, MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";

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
  const [step, setStep] = useState<"idle" | "mood" | "energy" | "loading" | "response" | "suggestions" | "alerts">("idle");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [energyLevel, setEnergyLevel] = useState([5]);
  const [isListening, setIsListening] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [checkinResponse, setCheckinResponse] = useState<CheckinResponse | null>(null);
  const [adaptedResult, setAdaptedResult] = useState<AdaptedResult | null>(null);
  const [location, setLocation] = useState("");
  const [proactiveAlerts, setProactiveAlerts] = useState<any[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const recognitionRef = useRef<any>(null);
  const { user } = useAuth();

  // Web Speech API support detection
  const speechSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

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
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  // Fetch proactive alerts periodically
  const fetchProactiveAlerts = useCallback(async () => {
    if (!user) return;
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
    } catch {
      // Silent fail for background alerts
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProactiveAlerts();
      const interval = setInterval(fetchProactiveAlerts, 10 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [user, fetchProactiveAlerts]);

  const handleMoodSelect = (moodId: string) => {
    setSelectedMood(moodId);
    setStep("energy");
  };

  const handleSubmitCheckin = async () => {
    if (!selectedMood || !user) return;
    setStep("loading");

    try {
      // Save to database
      await supabase.from("mood_checkins").insert({
        user_id: user.id,
        mood: selectedMood,
        energy_level: energyLevel[0],
        notes: voiceText || null,
        context: { location, timestamp: new Date().toISOString() },
      });

      // Get AI response
      const { data, error } = await supabase.functions.invoke("ai-mood-companion", {
        body: { action: "checkin_response", mood: selectedMood, energyLevel: energyLevel[0], location },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setCheckinResponse(data.result);
      speak(data.result.response);
      setStep("response");

      // Also get adapted suggestions
      const { data: sugData, error: sugError } = await supabase.functions.invoke("ai-mood-companion", {
        body: { action: "adapt_itinerary", mood: selectedMood, energyLevel: energyLevel[0], location },
      });

      if (!sugError && sugData?.result) {
        setAdaptedResult(sugData.result);
      }
    } catch (e: any) {
      toast.error(e.message || "Something went wrong");
      setStep("mood");
    }
  };

  const resetCheckin = () => {
    setStep("idle");
    setSelectedMood(null);
    setEnergyLevel([5]);
    setVoiceText("");
    setCheckinResponse(null);
    setAdaptedResult(null);
  };

  return (
    <>
      {/* Floating FAB */}
      <motion.button
        onClick={() => { setIsOpen(!isOpen); if (!isOpen) setStep("idle"); }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent shadow-xl shadow-primary/30 flex items-center justify-center hover:scale-110 transition-transform"
        whileTap={{ scale: 0.9 }}
        animate={{ rotate: isOpen ? 45 : 0 }}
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
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-24 right-6 z-50 w-[360px] max-h-[520px] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10 p-4 border-b border-border/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <img src={logo} alt="Aero" className="w-7 h-7 rounded-full" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm">Hey! How are you feeling?</h3>
                  <p className="text-xs text-muted-foreground">Your mood shapes your journey</p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              <AnimatePresence mode="wait">
                {/* Idle State */}
                {step === "idle" && (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                    {/* Proactive alerts preview */}
                    {proactiveAlerts.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Active Alerts</p>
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
                                "p-2.5 rounded-xl border text-left",
                                alert.priority === "high" ? "bg-destructive/5 border-destructive/20" : "bg-muted/30 border-border/50"
                              )}
                            >
                              <div className="flex items-start gap-2">
                                <AIco className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">{alert.title}</p>
                                  <p className="text-[10px] text-muted-foreground line-clamp-2">{alert.message}</p>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                        {proactiveAlerts.length > 2 && (
                          <a href="/dashboard/companion-alerts" className="text-[10px] text-primary hover:underline block text-center">
                            View all {proactiveAlerts.length} alerts →
                          </a>
                        )}
                      </div>
                    )}
                    <Button onClick={() => setStep("mood")} className="w-full bg-gradient-to-r from-primary to-accent text-primary-foreground rounded-xl h-12 text-sm font-semibold">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Check In with Aero
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => setStep("mood")} className="p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors text-left">
                        <span className="text-lg">😌</span>
                        <p className="text-xs font-medium mt-1">Quick mood check</p>
                      </button>
                      <button onClick={() => setStep("mood")} className="p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors text-left">
                        <span className="text-lg">🗺️</span>
                        <p className="text-xs font-medium mt-1">Adapt my plans</p>
                      </button>
                    </div>
                    {speechSupported && (
                      <p className="text-[10px] text-muted-foreground text-center">🎤 Voice supported — tap the mic to speak</p>
                    )}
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
                    {/* Voice input */}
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
                      <span className="text-3xl">{moods.find(m => m.id === selectedMood)?.emoji}</span>
                      <p className="text-sm font-medium mt-2">What's your energy level?</p>
                    </div>
                    <div className="px-2 space-y-2">
                      <Slider
                        value={energyLevel}
                        onValueChange={setEnergyLevel}
                        min={1}
                        max={10}
                        step={1}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>🔋 Low</span>
                        <span className="font-bold text-foreground text-lg">{energyLevel[0]}/10</span>
                        <span>⚡ High</span>
                      </div>
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="Your location (optional)"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-muted/50 border border-border text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <Button onClick={handleSubmitCheckin} className="w-full rounded-xl h-11 bg-gradient-to-r from-primary to-accent text-primary-foreground">
                      <Send className="w-4 h-4 mr-2" />
                      Get Personalized Suggestions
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
                    <p className="text-sm text-muted-foreground">Aero is thinking about you...</p>
                  </motion.div>
                )}

                {/* AI Response */}
                {step === "response" && checkinResponse && (
                  <motion.div key="response" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                    <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-xl p-3 border border-primary/10">
                      <div className="flex items-start gap-2">
                        <span className="text-2xl">{checkinResponse.moodEmoji}</span>
                        <p className="text-sm leading-relaxed">{checkinResponse.response}</p>
                      </div>
                    </div>

                    <div className="bg-muted/30 rounded-xl p-3 border border-border/50">
                      <p className="text-xs font-semibold text-muted-foreground mb-1">💡 Quick Suggestion</p>
                      <p className="text-sm">{checkinResponse.quickSuggestion}</p>
                    </div>

                    <div className="bg-muted/30 rounded-xl p-3 border border-border/50">
                      <p className="text-xs font-semibold text-muted-foreground mb-1">🔋 Energy Tip</p>
                      <p className="text-sm">{checkinResponse.energyAdvice}</p>
                    </div>

                    {adaptedResult && (
                      <Button onClick={() => setStep("suggestions")} variant="outline" className="w-full rounded-xl">
                        <ChevronUp className="w-4 h-4 mr-2" />
                        View Adapted Activities ({adaptedResult.adaptedSuggestions?.length || 0})
                      </Button>
                    )}

                    <Button onClick={resetCheckin} variant="ghost" className="w-full text-xs">
                      Check in again
                    </Button>
                  </motion.div>
                )}

                {/* Adapted Suggestions */}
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
                                <p className="text-[10px] text-muted-foreground mt-0.5">⏱ {sug.duration}</p>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {adaptedResult.wellnessTip && (
                      <div className="bg-gradient-to-br from-green-500/5 to-emerald-500/5 rounded-xl p-3 border border-green-500/10">
                        <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-1">🌿 Wellness Tip</p>
                        <p className="text-xs">{adaptedResult.wellnessTip}</p>
                      </div>
                    )}

                    {adaptedResult.encouragement && (
                      <p className="text-xs text-center text-muted-foreground italic">{adaptedResult.encouragement}</p>
                    )}

                    <div className="flex gap-2">
                      <Button onClick={() => setStep("response")} variant="outline" className="flex-1 rounded-xl text-xs">
                        Back
                      </Button>
                      <Button onClick={resetCheckin} variant="ghost" className="flex-1 text-xs">
                        New check-in
                      </Button>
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
