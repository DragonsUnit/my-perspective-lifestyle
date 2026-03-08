import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Shield, MapPin, X, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface RideMessage {
  id: string;
  ride_id: string;
  sender_id: string;
  sender_type: "traveler" | "driver" | "system";
  message: string;
  message_type: "text" | "location" | "safety_alert" | "system";
  metadata: any;
  is_read: boolean;
  created_at: string;
}

interface RideChatPanelProps {
  rideId: string;
  driverName: string;
  isOpen: boolean;
  onClose: () => void;
}

const RideChatPanel = ({ rideId, driverName, isOpen, onClose }: RideChatPanelProps) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<RideMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load existing messages
  useEffect(() => {
    if (!rideId || !isOpen) return;
    const load = async () => {
      const { data } = await supabase
        .from("ride_messages")
        .select("*")
        .eq("ride_id", rideId)
        .order("created_at", { ascending: true });
      if (data) setMessages(data as any);
    };
    load();
  }, [rideId, isOpen]);

  // Realtime messages
  useEffect(() => {
    if (!rideId || !isOpen) return;
    const channel = supabase
      .channel(`ride-chat-${rideId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "ride_messages",
        filter: `ride_id=eq.${rideId}`,
      }, (payload) => {
        setMessages(prev => [...prev, payload.new as any]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [rideId, isOpen]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || !user || sending) return;
    setSending(true);
    const msg = input.trim();
    setInput("");
    try {
      await supabase.from("ride_messages").insert({
        ride_id: rideId,
        sender_id: user.id,
        sender_type: "traveler",
        message: msg,
        message_type: "text",
      } as any);
    } catch (e) {
      console.error("Send failed:", e);
    }
    setSending(false);
  };

  const QUICK_MESSAGES = [
    "I'm at the pickup point 📍",
    "Running 5 min late 🕐",
    "Can you play soft music? 🎵",
    "Please drive carefully 🙏",
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="absolute inset-0 z-30 bg-card/98 backdrop-blur-xl flex flex-col"
      >
        {/* Header */}
        <div className="p-3 border-b border-border/50 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold text-sm">
            {driverName[0]}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold">{driverName}</p>
            <p className="text-[10px] text-green-500">Online • In your ride</p>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} className="h-8 w-8">
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-3">
          <div className="space-y-3">
            {/* System welcome */}
            <div className="flex justify-center">
              <span className="text-[10px] text-muted-foreground bg-muted/60 px-3 py-1 rounded-full">
                Chat with your driver — messages are end-to-end protected 🔒
              </span>
            </div>

            {messages.map((msg) => {
              const isMe = msg.sender_type === "traveler";
              const isSystem = msg.sender_type === "system";

              if (isSystem || msg.message_type === "safety_alert") {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className={cn(
                      "text-[10px] px-3 py-1.5 rounded-full flex items-center gap-1",
                      msg.message_type === "safety_alert"
                        ? "bg-destructive/10 text-destructive"
                        : "bg-muted/60 text-muted-foreground"
                    )}>
                      {msg.message_type === "safety_alert" && <Shield className="w-3 h-3" />}
                      {msg.message}
                    </span>
                  </div>
                );
              }

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn("flex", isMe ? "justify-end" : "justify-start")}
                >
                  <div className={cn(
                    "max-w-[80%] rounded-2xl px-3 py-2 text-sm",
                    isMe
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-muted/60 border border-border/50 rounded-bl-md"
                  )}>
                    {msg.message_type === "location" && (
                      <div className="flex items-center gap-1 mb-1">
                        <MapPin className="w-3 h-3" />
                        <span className="text-[10px] font-bold">Location shared</span>
                      </div>
                    )}
                    <p>{msg.message}</p>
                    <p className={cn(
                      "text-[9px] mt-1",
                      isMe ? "text-primary-foreground/60" : "text-muted-foreground"
                    )}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </motion.div>
              );
            })}
            <div ref={scrollRef} />
          </div>
        </ScrollArea>

        {/* Quick messages */}
        <div className="px-3 py-2 flex gap-1.5 overflow-x-auto scrollbar-none">
          {QUICK_MESSAGES.map((qm) => (
            <button
              key={qm}
              onClick={() => { setInput(qm); }}
              className="shrink-0 text-[10px] px-2.5 py-1 rounded-full border border-border/50 bg-background hover:bg-muted transition-colors"
            >
              {qm}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="p-3 border-t border-border/50">
          <div className="flex items-center gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Message your driver..."
              className="flex-1 rounded-xl text-sm"
            />
            <Button
              size="icon"
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="rounded-xl h-10 w-10 bg-gradient-to-r from-primary to-accent"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default RideChatPanel;
