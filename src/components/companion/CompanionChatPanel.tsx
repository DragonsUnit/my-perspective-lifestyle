import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Mic, MicOff, Sparkles, X, ChevronRight, ChevronLeft,
  Plane, Hotel, MapPin, Heart, Calendar, Loader2, Bot, User,
  Navigation, Cloud, Star, ArrowRight, ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { HotelCardInline } from "./chat/HotelCardInline";
import { BookingSummaryInline } from "./chat/BookingSummaryInline";
import { WeatherInline } from "./chat/WeatherInline";
import logo from "@/assets/logo.png";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolResults?: any[];
  timestamp: Date;
}

const GREETING_SUGGESTIONS = [
  { label: "Plan a relaxing trip", icon: Sparkles, prompt: "I need a relaxing getaway this weekend. Something with nature and quiet." },
  { label: "Find a beach hotel", icon: Hotel, prompt: "Find me a beautiful beach hotel for 2 people, under $200/night" },
  { label: "Show my bookings", icon: Calendar, prompt: "Show me my upcoming bookings and trips" },
  { label: "Explore nearby", icon: MapPin, prompt: "What interesting experiences are available near popular destinations?" },
];

export const CompanionChatPanel = ({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const speechSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 300);
  }, [isOpen]);

  const startListening = useCallback(() => {
    if (!speechSupported) return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results).map((r: any) => r[0].transcript).join("");
      setInput(transcript);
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

  // Handle navigation commands from AI
  const handleNavigation = useCallback((route: string) => {
    navigate(route);
    toast.success("Navigating...", { description: `Opening ${route}` });
  }, [navigate]);

  // Process tool results and extract actionable data
  const processToolResults = (toolResults: any[]) => {
    const processed: any = { hotels: [], services: [], bookings: [], navigations: [], weather: [] };
    for (const tr of toolResults) {
      if (tr.tool === "search_hotels" && tr.result?.hotels) processed.hotels.push(...tr.result.hotels);
      if (tr.tool === "get_hotel_detail" && tr.result?.hotel) processed.hotels.push({ ...tr.result.hotel, rooms: tr.result.rooms, reviews: tr.result.reviews });
      if (tr.tool === "search_services" && tr.result?.services) processed.services.push(...tr.result.services);
      if (tr.tool === "get_user_bookings") { processed.bookings.push(...(tr.result?.bookings || []), ...(tr.result?.hotelBookings || [])); }
      if (tr.tool === "navigate_app" && tr.result?.route) { processed.navigations.push(tr.result); handleNavigation(tr.result.route); }
      if (tr.tool === "get_weather" && tr.result?.temp) processed.weather.push(tr.result);
    }
    return processed;
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text.trim(),
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const conversationMessages = [...messages, userMessage].map(m => ({
        role: m.role,
        content: m.content,
      }));

      const { data, error } = await supabase.functions.invoke("ai-travel-agent", {
        body: {
          messages: conversationMessages,
          userId: user?.id || null,
        },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        throw new Error(data.error);
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.message || "Let me help you with that!",
        toolResults: data.toolResults || [],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (e: any) {
      console.error("Chat error:", e);
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: "Hmm, I hit a snag. Let me try again — could you rephrase that? 🤔",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // Render a single message with rich content
  const renderMessage = (msg: Message) => {
    const isUser = msg.role === "user";
    const processed = msg.toolResults?.length ? processToolResults(msg.toolResults) : null;

    return (
      <motion.div
        key={msg.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn("flex gap-2.5 mb-4", isUser ? "flex-row-reverse" : "flex-row")}
      >
        {/* Avatar */}
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5",
          isUser ? "bg-primary/10" : "bg-gradient-to-br from-primary to-accent"
        )}>
          {isUser ? (
            <User className="w-4 h-4 text-primary" />
          ) : (
            <img src={logo} alt="Aero" className="w-5 h-5 rounded-full" />
          )}
        </div>

        {/* Content */}
        <div className={cn("flex flex-col gap-2 max-w-[85%] min-w-0", isUser ? "items-end" : "items-start")}>
          <div className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "bg-primary text-primary-foreground rounded-tr-md"
              : "bg-muted/60 text-foreground rounded-tl-md border border-border/50"
          )}>
            <MessageContent content={msg.content} onNavigate={handleNavigation} />
          </div>

          {/* Rich content from tool results */}
          {processed?.hotels?.length > 0 && (
            <div className="w-full space-y-2">
              {processed.hotels.slice(0, 3).map((hotel: any) => (
                <HotelCardInline key={hotel.id} hotel={hotel} onViewDetail={() => handleNavigation(`/hotels/${hotel.id}`)} />
              ))}
              {processed.hotels.length > 3 && (
                <button
                  onClick={() => handleNavigation("/hotels")}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  View all {processed.hotels.length} results <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {processed?.bookings?.length > 0 && (
            <div className="w-full space-y-2">
              {processed.bookings.slice(0, 3).map((booking: any, i: number) => (
                <BookingSummaryInline key={booking.id || i} booking={booking} />
              ))}
            </div>
          )}

          {processed?.weather?.length > 0 && (
            <div className="w-full">
              {processed.weather.map((w: any, i: number) => (
                <WeatherInline key={i} weather={w} />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 420, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          className="h-full border-l border-border bg-card/50 backdrop-blur-xl flex flex-col overflow-hidden relative shrink-0"
        >
          {/* Header */}
          <div className="p-4 border-b border-border/50 bg-gradient-to-r from-primary/5 via-accent/5 to-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <motion.div
                  className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20"
                  animate={isLoading ? { scale: [1, 1.1, 1] } : {}}
                  transition={isLoading ? { repeat: Infinity, duration: 0.8 } : {}}
                >
                  <img src={logo} alt="Aero" className="w-7 h-7 rounded-full" />
                </motion.div>
                <div>
                  <h3 className="font-display font-bold text-sm text-foreground">Aero</h3>
                  <p className="text-[11px] text-muted-foreground">Your travel companion</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={onToggle} className="h-8 w-8">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-1">
            {messages.length === 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col justify-center">
                <div className="text-center mb-6">
                  <motion.div
                    className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center mx-auto mb-4 shadow-xl shadow-primary/20"
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                  >
                    <img src={logo} alt="Aero" className="w-10 h-10 rounded-full" />
                  </motion.div>
                  <h3 className="font-display font-bold text-lg text-foreground">Hey there! I'm Aero ✨</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Tell me where you want to go, what mood you're in, or what you need — I'll handle the rest.
                  </p>
                </div>
                <div className="space-y-2">
                  {GREETING_SUGGESTIONS.map((s, i) => (
                    <motion.button
                      key={s.label}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.08 }}
                      onClick={() => sendMessage(s.prompt)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-background/60 hover:bg-muted/60 hover:border-primary/30 transition-all text-left group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <s.icon className="w-4 h-4 text-primary" />
                      </div>
                      <span className="text-sm text-foreground font-medium">{s.label}</span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}

            {messages.map(renderMessage)}

            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-2.5 mb-4"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
                  <img src={logo} alt="Aero" className="w-5 h-5 rounded-full" />
                </div>
                <div className="bg-muted/60 rounded-2xl rounded-tl-md px-4 py-3 border border-border/50">
                  <div className="flex items-center gap-1.5">
                    <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-2 h-2 rounded-full bg-primary/60" />
                    <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2 h-2 rounded-full bg-primary/60" />
                    <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2 h-2 rounded-full bg-primary/60" />
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-border/50 bg-background/80 backdrop-blur-sm">
            <div className="flex items-end gap-2">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Plan a trip, find a hotel, check bookings..."
                  rows={1}
                  className="w-full resize-none rounded-xl border border-border bg-muted/30 px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 placeholder:text-muted-foreground/60"
                  style={{ maxHeight: 120, minHeight: 40 }}
                  onInput={(e) => {
                    const t = e.currentTarget;
                    t.style.height = "auto";
                    t.style.height = Math.min(t.scrollHeight, 120) + "px";
                  }}
                />
                {speechSupported && (
                  <button
                    onClick={isListening ? stopListening : startListening}
                    className={cn(
                      "absolute right-2 bottom-2 p-1 rounded-full transition-colors",
                      isListening ? "text-destructive bg-destructive/10" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                )}
              </div>
              <Button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="h-10 w-10 rounded-xl bg-gradient-to-r from-primary to-accent hover:opacity-90 shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Parse message content for special markers
const MessageContent = ({ content, onNavigate }: { content: string; onNavigate: (route: string) => void }) => {
  // Split content by markers and render
  const parts = content.split(/(\[NAVIGATE:[^\]]+\]|\[MAP:[^\]]+\])/g);
  
  return (
    <div className="whitespace-pre-wrap">
      {parts.map((part, i) => {
        const navMatch = part.match(/\[NAVIGATE:([^\]]+)\]/);
        if (navMatch) {
          return (
            <button
              key={i}
              onClick={() => onNavigate(navMatch[1])}
              className="inline-flex items-center gap-1 text-primary underline underline-offset-2 hover:text-primary/80"
            >
              <ExternalLink className="w-3 h-3" /> View
            </button>
          );
        }
        const mapMatch = part.match(/\[MAP:([^\]]+)\]/);
        if (mapMatch) {
          return (
            <button
              key={i}
              onClick={() => onNavigate("/dashboard/map")}
              className="inline-flex items-center gap-1 text-primary underline underline-offset-2 hover:text-primary/80"
            >
              <MapPin className="w-3 h-3" /> Open Map
            </button>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
};
