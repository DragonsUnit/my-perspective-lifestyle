import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles, Brain, Code2, Briefcase, Palette, Heart, BarChart3, Workflow,
  Send, Loader2, Bot, ChevronRight, Cpu, Zap, ArrowUpRight, Check, Loader,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type AgentId =
  | "concierge" | "researcher" | "coder" | "strategist"
  | "creative" | "wellness" | "data" | "ops";

const AGENTS: { id: AgentId; name: string; tagline: string; icon: any; color: string; sample: string }[] = [
  { id: "concierge", name: "Travel Concierge", tagline: "Plans trips, stays & flights end-to-end", icon: Sparkles, color: "from-primary to-secondary", sample: "Plan a 5-day luxury trip to Kyoto in April for 2 adults." },
  { id: "researcher", name: "Deep Researcher", tagline: "Investigates topics & synthesizes insights", icon: Brain, color: "from-purple-500 to-pink-500", sample: "Compare top 3 EV battery chemistries in 2026." },
  { id: "coder", name: "Code Architect", tagline: "Writes production-grade code & reviews", icon: Code2, color: "from-emerald-500 to-teal-500", sample: "Design a rate-limited webhook receiver in TypeScript." },
  { id: "strategist", name: "Business Strategist", tagline: "Strategy, GTM & 30/60/90 plans", icon: Briefcase, color: "from-blue-500 to-indigo-500", sample: "Launch plan for a wellness SaaS in Sri Lanka." },
  { id: "creative", name: "Creative Director", tagline: "Names, taglines & brand concepts", icon: Palette, color: "from-orange-500 to-rose-500", sample: "Write a feed post celebrating my Kyoto trip and let me post it." },
  { id: "wellness", name: "Wellness Coach", tagline: "Empathic, actionable wellbeing guidance", icon: Heart, color: "from-pink-500 to-rose-400", sample: "Help me do my daily check-in and earn points." },
  { id: "data", name: "Data Analyst", tagline: "Metrics, SQL & chart recipes", icon: BarChart3, color: "from-cyan-500 to-sky-500", sample: "Open the admin dashboard so I can review platform analytics." },
  { id: "ops", name: "Ops Orchestrator", tagline: "Decomposes goals into runbooks", icon: Workflow, color: "from-amber-500 to-orange-500", sample: "Update my profile name to 'Aero Explorer'." },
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

type ActionType =
  | { type: "navigate"; label: string; path: string }
  | { type: "open_url"; label: string; url: string }
  | { type: "create_post"; label: string; content: string }
  | { type: "update_profile"; label: string; full_name?: string }
  | { type: "award_points"; label: string; amount: number; reason: string };

type Msg = { role: "user" | "assistant"; content: string; actions?: ActionType[]; done?: Record<number, "ok" | "err"> };

const ALLOWED_PATHS = new Set([
  "/admin", "/dashboard", "/dashboard/profile", "/dashboard/rewards",
  "/dashboard/trips", "/dashboard/messages", "/dashboard/notifications",
  "/agents", "/ecosystem", "/aero", "/aero/agent", "/hotels", "/flights",
  "/rides", "/food", "/wanderfeed", "/community", "/business",
]);

export default function AgenticPlatform() {
  const navigate = useNavigate();
  const [agent, setAgent] = useState<AgentId>("concierge");
  const [model, setModel] = useState(MODELS[0].id);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const active = AGENTS.find((a) => a.id === agent)!;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => { setMessages([]); }, [agent]);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("agentic-platform", {
        body: { agent, model, messages: next.map(({ role, content }) => ({ role, content })) },
      });
      if (error) throw error;
      setMessages([...next, {
        role: "assistant",
        content: data.message ?? "(no reply)",
        actions: Array.isArray(data.actions) ? data.actions : [],
        done: {},
      }]);
    } catch (e: any) {
      toast.error(e.message ?? "Agent failed");
    } finally {
      setLoading(false);
    }
  }

  async function runAction(msgIdx: number, actionIdx: number, action: ActionType) {
    const key = `${msgIdx}-${actionIdx}`;
    setRunning(key);
    try {
      if (action.type === "navigate") {
        if (!ALLOWED_PATHS.has(action.path)) throw new Error("Path not allowed");
        navigate(action.path);
        toast.success(`Opened ${action.path}`);
      } else if (action.type === "open_url") {
        window.open(action.url, "_blank", "noopener,noreferrer");
      } else if (action.type === "create_post") {
        const { data: u } = await supabase.auth.getUser();
        if (!u.user) { toast.error("Sign in required"); navigate("/auth"); return; }
        const { error } = await supabase.from("feed_posts").insert({
          user_id: u.user.id, caption: action.content.slice(0, 1000),
        });
        if (error) throw error;
        toast.success("Posted to your feed");
      } else if (action.type === "update_profile") {
        const { data: u } = await supabase.auth.getUser();
        if (!u.user) { toast.error("Sign in required"); navigate("/auth"); return; }
        const patch: Record<string, any> = {};
        if (action.full_name) patch.full_name = action.full_name;
        if (!Object.keys(patch).length) throw new Error("Nothing to update");
        const { error } = await supabase.from("profiles").update(patch).eq("user_id", u.user.id);
        if (error) throw error;
        toast.success("Profile updated");
      } else if (action.type === "award_points") {
        const { error } = await supabase.rpc("award_points", {
          _amount: Math.min(Math.max(action.amount, 1), 50),
          _reason: action.reason,
        });
        if (error) throw error;
        toast.success(`+${action.amount} points`);
      }
      setMessages((prev) => prev.map((m, i) =>
        i === msgIdx ? { ...m, done: { ...(m.done ?? {}), [actionIdx]: "ok" } } : m));
    } catch (e: any) {
      toast.error(e.message ?? "Action failed");
      setMessages((prev) => prev.map((m, i) =>
        i === msgIdx ? { ...m, done: { ...(m.done ?? {}), [actionIdx]: "err" } } : m));
    } finally {
      setRunning(null);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background">
      <div className="relative overflow-hidden border-b border-border/50">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
        <div className="relative max-w-6xl mx-auto px-4 py-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-4"
          >
            <Cpu className="w-3 h-3" /> Agentic Platform · 8 agents · 8 models · live actions
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-3">One platform. Many minds.</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Specialist agents now trigger real actions inside your app — open pages, post to your feed, update your profile, claim rewards.
          </p>
          <div className="flex flex-wrap gap-2 justify-center mt-5">
            <Link to="/aero/agent"><Button variant="outline" size="sm"><Zap className="w-3.5 h-3.5" /> Aero Agent (flights & email)</Button></Link>
            <Link to="/ecosystem"><Button variant="ghost" size="sm">Ecosystem <ChevronRight className="w-3.5 h-3.5" /></Button></Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-[320px_1fr] gap-6">
        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Agents</h2>
          {AGENTS.map((a) => {
            const Icon = a.icon;
            const isActive = a.id === agent;
            return (
              <motion.button
                key={a.id} whileHover={{ x: 4 }} onClick={() => setAgent(a.id)}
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
              <SelectTrigger className="w-[240px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    <span className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{m.tier}</Badge>{m.label}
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
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}>
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">{m.content}</div>
                    {m.role === "assistant" && m.actions && m.actions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {m.actions.map((a, ai) => {
                          const key = `${i}-${ai}`;
                          const status = m.done?.[ai];
                          return (
                            <Button
                              key={ai} size="sm"
                              variant={status === "ok" ? "secondary" : "default"}
                              onClick={() => runAction(i, ai, a)}
                              disabled={running === key || status === "ok"}
                              className="gap-1.5"
                            >
                              {running === key ? <Loader className="w-3.5 h-3.5 animate-spin" />
                                : status === "ok" ? <Check className="w-3.5 h-3.5" />
                                : <ArrowUpRight className="w-3.5 h-3.5" />}
                              {a.label}
                            </Button>
                          );
                        })}
                      </div>
                    )}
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

          <form onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="border-t border-border/50 p-3 flex gap-2 bg-background/50">
            <Input value={input} onChange={(e) => setInput(e.target.value)}
              placeholder={`Message ${active.name}…`} disabled={loading} />
            <Button type="submit" disabled={loading || !input.trim()}><Send className="w-4 h-4" /></Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
