import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Sparkles, Brain, Code2, Briefcase, Palette, Heart, BarChart3, Workflow,
  Send, Loader2, Bot, ChevronRight, Cpu, Zap,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

type AgentId =
  | "concierge" | "researcher" | "coder" | "strategist"
  | "creative" | "wellness" | "data" | "ops";

const AGENTS: { id: AgentId; name: string; tagline: string; icon: any; color: string; sample: string }[] = [
  { id: "concierge", name: "Travel Concierge", tagline: "Plans trips, stays & flights end-to-end", icon: Sparkles, color: "from-primary to-secondary", sample: "Plan a 5-day luxury trip to Kyoto in April for 2 adults, $4k budget." },
  { id: "researcher", name: "Deep Researcher", tagline: "Investigates topics & synthesizes insights", icon: Brain, color: "from-purple-500 to-pink-500", sample: "Compare top 3 EV battery chemistries in 2026." },
  { id: "coder", name: "Code Architect", tagline: "Writes production-grade code & reviews", icon: Code2, color: "from-emerald-500 to-teal-500", sample: "Design a rate-limited webhook receiver in TypeScript." },
  { id: "strategist", name: "Business Strategist", tagline: "Strategy, GTM & 30/60/90 plans", icon: Briefcase, color: "from-blue-500 to-indigo-500", sample: "Launch plan for a wellness SaaS in Sri Lanka." },
  { id: "creative", name: "Creative Director", tagline: "Names, taglines & brand concepts", icon: Palette, color: "from-orange-500 to-rose-500", sample: "3 brand concepts for an AI-powered yoga retreat." },
  { id: "wellness", name: "Wellness Coach", tagline: "Empathic, actionable wellbeing guidance", icon: Heart, color: "from-pink-500 to-rose-400", sample: "I'm stressed before a big trip — how do I sleep tonight?" },
  { id: "data", name: "Data Analyst", tagline: "Metrics, SQL & chart recipes", icon: BarChart3, color: "from-cyan-500 to-sky-500", sample: "Suggest KPIs for a food-delivery dashboard." },
  { id: "ops", name: "Ops Orchestrator", tagline: "Decomposes goals into runbooks", icon: Workflow, color: "from-amber-500 to-orange-500", sample: "Onboard a new restaurant partner in 7 days." },
];

const MODELS = [
  { id: "google/gemini-3-flash-preview", label: "Gemini 3 Flash · fast default", tier: "Fast" },
  { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro · deep reasoning", tier: "Pro" },
  { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash · balanced", tier: "Balanced" },
  { id: "google/gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite · cheapest", tier: "Lite" },
  { id: "openai/gpt-5", label: "GPT-5 · top accuracy", tier: "Pro" },
  { id: "openai/gpt-5-mini", label: "GPT-5 Mini · balanced", tier: "Balanced" },
  { id: "openai/gpt-5-nano", label: "GPT-5 Nano · ultra-fast", tier: "Fast" },
  { id: "openai/gpt-5.2", label: "GPT-5.2 · enhanced reasoning", tier: "Pro" },
];

type Msg = { role: "user" | "assistant"; content: string };

export default function AgenticPlatform() {
  const [agent, setAgent] = useState<AgentId>("concierge");
  const [model, setModel] = useState(MODELS[0].id);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const active = AGENTS.find((a) => a.id === agent)!;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    setMessages([]);
  }, [agent]);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
      const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const res = await fetch(`${SUPABASE_URL}/functions/v1/agentic-platform`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
        body: JSON.stringify({ agent, model, messages: next }),
      });

      if (!res.ok || !res.body) {
        const t = await res.text();
        throw new Error(t || "Agent failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistant = "";
      setMessages([...next, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const l = line.trim();
          if (!l.startsWith("data:")) continue;
          const data = l.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data);
            const delta = json.choices?.[0]?.delta?.content;
            if (delta) {
              assistant += delta;
              setMessages([...next, { role: "assistant", content: assistant }]);
            }
          } catch {}
        }
      }
    } catch (e: any) {
      toast.error(e.message ?? "Agent failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background">
      {/* Hero */}
      <div className="relative overflow-hidden border-b border-border/50">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
        <div className="relative max-w-6xl mx-auto px-4 py-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-4"
          >
            <Cpu className="w-3 h-3" /> Agentic Platform · 8 agents · 8 models
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-3">
            One platform. Many minds.
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Pick a specialist agent, choose the LLM that powers it, and get focused, expert-grade output — streamed live.
          </p>
          <div className="flex flex-wrap gap-2 justify-center mt-5">
            <Link to="/aero/agent"><Button variant="outline" size="sm"><Zap className="w-3.5 h-3.5" /> Try the action-taking Aero Agent</Button></Link>
            <Link to="/ecosystem"><Button variant="ghost" size="sm">Explore ecosystem <ChevronRight className="w-3.5 h-3.5" /></Button></Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-[320px_1fr] gap-6">
        {/* Agent selector */}
        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Agents</h2>
          {AGENTS.map((a) => {
            const Icon = a.icon;
            const isActive = a.id === agent;
            return (
              <motion.button
                key={a.id}
                whileHover={{ x: 4 }}
                onClick={() => setAgent(a.id)}
                className={`w-full text-left p-3 rounded-xl border transition flex gap-3 items-start ${
                  isActive ? "border-primary/40 bg-primary/5" : "border-border/50 bg-card/40 hover:bg-muted/50"
                }`}
              >
                <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${a.color} flex items-center justify-center text-white shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{a.name}</div>
                  <div className="text-xs text-muted-foreground line-clamp-2">{a.tagline}</div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Conversation */}
        <Card className="bg-card/60 backdrop-blur border-border/50 overflow-hidden flex flex-col">
          <div className="border-b border-border/50 p-4 flex flex-wrap items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${active.color} flex items-center justify-center text-white`}>
              <active.icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">{active.name}</div>
              <div className="text-xs text-muted-foreground">{active.tagline}</div>
            </div>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger className="w-[240px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    <span className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{m.tier}</Badge>
                      {m.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div ref={scrollRef} className="h-[55vh] overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground py-10">
                <Bot className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm mb-3">Start a conversation with {active.name}.</p>
                <button
                  onClick={() => send(active.sample)}
                  className="text-xs px-3 py-2 rounded-lg bg-muted/50 hover:bg-muted transition border border-border/50"
                >
                  Try: "{active.sample}"
                </button>
              </div>
            )}
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}>
                    {m.content || (loading && i === messages.length - 1 ? "…" : "")}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> {active.name} is thinking…
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="border-t border-border/50 p-3 flex gap-2 bg-background/50"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message ${active.name}…`}
              disabled={loading}
            />
            <Button type="submit" disabled={loading || !input.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
