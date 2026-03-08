import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Volume2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CompanionData {
  greeting: string;
  observation: string;
  suggestion: string;
  mood: string;
  animation: string;
  voiceResponse: string;
  quickActions: { label: string; action: string; icon: string }[];
}

interface ARCompanionAvatarProps {
  data: CompanionData | null;
  visible: boolean;
  onSpeak: (text: string) => void;
  onVoiceCommand: (command: string) => void;
  loading?: boolean;
}

const moodEmojis: Record<string, string> = {
  excited: "🤩",
  calm: "😌",
  curious: "🧐",
  encouraging: "💪",
  playful: "😄",
};

const animationVariants: Record<string, any> = {
  wave: { rotate: [0, 15, -15, 15, 0], transition: { duration: 1.5 } },
  point: { x: [0, 10, 0], transition: { duration: 0.8 } },
  nod: { y: [0, -5, 0, -3, 0], transition: { duration: 0.6 } },
  think: { rotate: [0, -5, 0], scale: [1, 0.95, 1], transition: { duration: 1.2 } },
  celebrate: { scale: [1, 1.2, 1], rotate: [0, 10, -10, 0], transition: { duration: 0.8 } },
};

export const ARCompanionAvatar = ({ data, visible, onSpeak, onVoiceCommand, loading }: ARCompanionAvatarProps) => {
  const [expanded, setExpanded] = useState(false);
  const [listening, setListening] = useState(false);

  const toggleListen = () => {
    if (listening) {
      setListening(false);
      return;
    }
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) return;
    setListening(true);
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onVoiceCommand(transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  if (!visible) return null;

  return (
    <motion.div
      className="absolute bottom-4 right-4 z-20"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
    >
      {/* Expanded companion panel */}
      <AnimatePresence>
        {expanded && data && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="absolute bottom-16 right-0 w-72 bg-black/80 backdrop-blur-xl rounded-xl border border-primary/20 p-3 shadow-2xl mb-2"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">{moodEmojis[data.mood] || "🤖"}</span>
              <span className="text-white font-bold text-sm">Aero</span>
              <span className="text-white/40 text-[10px] capitalize">{data.mood}</span>
              <Button
                size="icon"
                variant="ghost"
                className="ml-auto h-6 w-6 text-white/60 hover:bg-white/10"
                onClick={() => onSpeak(data.voiceResponse)}
              >
                <Volume2 className="w-3.5 h-3.5" />
              </Button>
            </div>

            <p className="text-white/90 text-xs mb-1">{data.greeting}</p>
            <p className="text-white/60 text-xs leading-relaxed mb-2">{data.observation}</p>

            <div className="bg-primary/10 rounded-lg p-2 mb-2">
              <p className="text-primary text-xs font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> {data.suggestion}
              </p>
            </div>

            {/* Quick actions */}
            <div className="flex flex-wrap gap-1.5">
              {data.quickActions?.map((qa, i) => (
                <button
                  key={i}
                  className="px-2 py-1 rounded-lg bg-white/10 text-white/80 text-[10px] font-medium hover:bg-white/20 transition-colors"
                  onClick={() => onVoiceCommand(qa.action)}
                >
                  {qa.icon} {qa.label}
                </button>
              ))}
            </div>

            {/* Voice input */}
            <div className="mt-2 flex items-center gap-2">
              <Button
                size="sm"
                variant={listening ? "destructive" : "ghost"}
                className={cn("h-7 text-xs", !listening && "text-white/70 hover:bg-white/10")}
                onClick={toggleListen}
              >
                {listening ? <MicOff className="w-3 h-3 mr-1" /> : <Mic className="w-3 h-3 mr-1" />}
                {listening ? "Stop" : "\"Hey Aero...\""}
              </Button>
              {listening && (
                <motion.div
                  className="flex gap-0.5"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="w-1 h-3 bg-primary rounded-full" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB */}
      <motion.button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          "w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-2xl border-2 transition-all",
          expanded ? "bg-primary border-primary text-primary-foreground" : "bg-black/60 backdrop-blur-sm border-primary/30 text-white"
        )}
        animate={data ? animationVariants[data.animation] || {} : {}}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        {loading ? (
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
            <Sparkles className="w-5 h-5" />
          </motion.div>
        ) : (
          "🧭"
        )}
      </motion.button>
    </motion.div>
  );
};
