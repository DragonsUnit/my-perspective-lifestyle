import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Mic, Sparkles, Wand2, Shield, Brain, Map, MapPin, ShieldCheck, Bell, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

type Msg = { role: "user" | "assistant"; content: string };

const SHORTCUTS = [
  { to: "/aero/plan", icon: Wand2, label: "Plan a trip", desc: "One-flow itinerary" },
  { to: "/aero/guardian", icon: Shield, label: "Trip Guardian", desc: "Live care" },
  { to: "/aero/dna", icon: Brain, label: "Travel DNA", desc: "Personalize" },
  { to: "/aero/trips", icon: Map, label: "My trips", desc: "History" },
];

const QUICK_PROMPTS = [
  { icon: Sparkles, text: "Plan a 2-day relaxing trip to Ella" },
  { icon: Wand2, text: "Build me a full Paris weekend with timing" },
  { icon: Shield, text: "What should I worry about on my upcoming trip?" },
  { icon: Brain, text: "Update my travel DNA: I prefer quiet rooms" },
];

const CompanionHome = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [alerts, setAlerts] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    const h = new Date().getHours();
    const tod = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    const name = (user?.user_metadata as any)?.full_name?.split(" ")[0] || "traveler";
    setGreeting(`${tod}, ${name} 🌿`);
  }, [user]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("smart_alerts")
      .select("*")
      .eq("is_dismissed", false)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => setAlerts(data ?? []));
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || streaming) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setStreaming(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aero-companion`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: next }),
      });

      if (resp.status === 429) { toast({ title: "Slow down", description: "AI rate limit reached. Try again shortly." }); setStreaming(false); return; }
      if (resp.status === 402) { toast({ title: "AI credits exhausted", description: "Add funds in workspace settings.", variant: "destructive" }); setStreaming(false); return; }
      if (!resp.ok || !resp.body) { setStreaming(false); return; }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      setMessages([...next, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") break;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              assistantText += delta;
              setMessages((prev) => {
                const copy = [...prev];
                copy[copy.length - 1] = { role: "assistant", content: assistantText };
                return copy;
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    } catch (e) {
      console.error(e);
      toast({ title: "Companion offline", description: "Couldn't reach Aero.", variant: "destructive" });
    } finally {
      setStreaming(false);
    }
  };

  const handleVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast({ title: "Voice not supported here" }); return; }
    const r = new SR();
    r.lang = "en-US";
    r.onresult = (e: any) => setInput(e.results[0][0].transcript);
    r.start();
  };

  const empty = messages.length === 0;

  return (
    <div className="px-4 pt-6 flex flex-col min-h-[calc(100vh-6rem)]">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs text-muted-foreground">Your travel companion</p>
          <h1 className="font-display text-2xl leading-tight">{greeting}</h1>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          {online ? <Wifi className="w-3.5 h-3.5 text-secondary" /> : <WifiOff className="w-3.5 h-3.5 text-accent" />}
          {online ? "Online" : "Offline-ready"}
        </div>
      </motion.div>

      {/* Smart alerts strip */}
      {alerts.length > 0 && (
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
          {alerts.map((a) => (
            <motion.div key={a.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="shrink-0">
              <Card className="px-3 py-2 flex items-center gap-2 bg-secondary/10 border-secondary/30">
                <Bell className="w-3.5 h-3.5 text-secondary" />
                <span className="text-xs">{a.title}</span>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Killer-feature shortcuts */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {SHORTCUTS.map((s) => (
          <Link key={s.to} to={s.to} className="group">
            <motion.div whileTap={{ scale: 0.95 }} className="flex flex-col items-center text-center p-2 rounded-2xl bg-card border border-border/60 hover:border-primary/40 hover:bg-primary/5 transition-all">
              <s.icon className="w-4 h-4 text-primary mb-1" />
              <p className="text-[10px] font-semibold leading-tight">{s.label}</p>
              <p className="text-[9px] text-muted-foreground leading-tight">{s.desc}</p>
            </motion.div>
          </Link>
        ))}
      </div>

      {/* Empty state hero */}
      {empty && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center my-8">
          <div className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-primary/10 text-primary mb-3">
            <ShieldCheck className="w-3.5 h-3.5" /> Final price upfront · No hidden fees
          </div>
          <h2 className="font-display text-xl mb-2">How can I help your trip today?</h2>
          <p className="text-sm text-muted-foreground mb-5">Chat with Aero to plan, book, or discover — all in one place.</p>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PROMPTS.map((q) => (
              <motion.button
                key={q.text}
                whileTap={{ scale: 0.96 }}
                onClick={() => send(q.text)}
                className="text-left p-3 rounded-2xl bg-card border border-border/60 hover:border-primary/40 hover:bg-primary/5 transition-all"
              >
                <q.icon className="w-4 h-4 text-primary mb-1.5" />
                <p className="text-xs leading-snug">{q.text}</p>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Messages */}
      <div className="flex-1 space-y-3 mb-3">
        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap",
                  m.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-card border border-border/60 rounded-bl-sm"
                )}
              >
                {m.content || <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:240ms]" />
                </span>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={scrollRef} />
      </div>

      {/* Input bar */}
      <div className="sticky bottom-20 mt-auto">
        <div className="flex items-center gap-2 bg-card/95 backdrop-blur-xl border border-border/60 rounded-2xl p-1.5 shadow-lg">
          <Button size="icon" variant="ghost" onClick={handleVoice} className="rounded-xl shrink-0">
            <Mic className="w-4 h-4" />
          </Button>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Ask Aero anything…"
            className="border-0 focus-visible:ring-0 bg-transparent text-sm"
          />
          <Button size="icon" onClick={() => send()} disabled={!input.trim() || streaming} className="rounded-xl shrink-0">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CompanionHome;
