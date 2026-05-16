import { useState, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Send, Sparkles, Plane, Hotel, Mail, Calendar, Database, Wrench, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";

type ToolCall = { tool: string; args: any; result: any };
type Msg = {
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCall[];
  pendingConfirmation?: boolean;
};

const TOOL_META: Record<string, { icon: any; label: string; color: string }> = {
  search_flights_duffel: { icon: Plane, label: "Duffel flight search", color: "bg-primary/10 text-primary" },
  search_flights_amadeus: { icon: Plane, label: "Amadeus flight search", color: "bg-secondary/10 text-secondary" },
  search_hotels_amadeus: { icon: Hotel, label: "Amadeus hotel search", color: "bg-accent/10 text-accent" },
  send_confirmation_email: { icon: Mail, label: "Send email (Resend)", color: "bg-emerald-500/10 text-emerald-600" },
  add_calendar_event: { icon: Calendar, label: "Google Calendar", color: "bg-blue-500/10 text-blue-600" },
  save_trip_plan: { icon: Database, label: "Save trip plan", color: "bg-purple-500/10 text-purple-600" },
};

const SUGGESTIONS = [
  "Find me a flight from CMB to DXB next Friday for 1 adult",
  "Search hotels in PAR from 2026-06-10 to 2026-06-14",
  "Plan a 4-day trip to London: flights from CMB + hotel + add to my calendar",
];

export default function AeroAgent() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string, opts: { approve?: boolean; asUser?: boolean } = {}) {
    const { approve = false, asUser = true } = opts;
    if ((!text.trim() && !approve) || loading) return;
    const next: Msg[] = asUser
      ? [...messages, { role: "user", content: text }]
      : [...messages];
    if (asUser) {
      setMessages(next);
      setInput("");
    }
    setLoading(true);

    try {
      const payloadMessages = asUser
        ? next.map(({ role, content }) => ({ role, content }))
        : [
            ...next.map(({ role, content }) => ({ role, content })),
            { role: "user" as const, content: text || "Approved. Proceed with the exact selection above." },
          ];
      const { data, error } = await supabase.functions.invoke("aero-agent", {
        body: { messages: payloadMessages, approve },
      });
      if (error) throw error;
      setMessages([
        ...next,
        {
          role: "assistant",
          content: data.message ?? "(no reply)",
          toolCalls: data.toolCalls ?? [],
          pendingConfirmation: !!data.pendingConfirmation,
        },
      ]);
    } catch (e: any) {
      toast.error(e.message ?? "Agent failed");
      setMessages([...next, { role: "assistant", content: "Something went wrong. Try again." }]);
    } finally {
      setLoading(false);
    }
  }

  function approveLast() {
    send("Approved — execute the exact selection above (email + calendar).", {
      approve: true,
      asUser: false,
    });
  }

  function rejectLast() {
    send("Cancel that. Don't send the email or add to calendar.");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background pb-24">
      <div className="max-w-3xl mx-auto px-4 pt-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-3">
            <Sparkles className="w-3 h-3" /> Live agent · 6 real tools
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Aero Agent</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real flight & hotel APIs · sends emails · adds to your calendar
          </p>
        </motion.div>

        {/* Tool legend */}
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {Object.entries(TOOL_META).map(([k, m]) => {
            const Icon = m.icon;
            return (
              <Badge key={k} variant="secondary" className={`${m.color} border-0 gap-1`}>
                <Icon className="w-3 h-3" /> {m.label}
              </Badge>
            );
          })}
        </div>

        {/* Conversation */}
        <Card className="bg-card/60 backdrop-blur border-border/50 overflow-hidden">
          <div ref={scrollRef} className="h-[55vh] overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground py-12">
                <Wrench className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm mb-4">Ask the agent to actually do something.</p>
                <div className="flex flex-col gap-2 max-w-md mx-auto">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-xs text-left px-3 py-2 rounded-lg bg-muted/50 hover:bg-muted transition border border-border/50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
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
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}>
                    {m.toolCalls && m.toolCalls.length > 0 && (
                      <div className="space-y-1.5 mb-3">
                        {m.toolCalls.map((tc, idx) => {
                          const meta = TOOL_META[tc.tool] ?? { icon: Wrench, label: tc.tool, color: "bg-muted" };
                          const Icon = meta.icon;
                          const pending = !!tc.result?.requires_confirmation;
                          const ok = !tc.result?.error && !pending;
                          return (
                            <motion.div
                              key={idx}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              className={`flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg ${meta.color}`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span className="font-medium">{meta.label}</span>
                              <span className="ml-auto opacity-70">
                                {pending ? "awaiting approval" : ok ? "✓" : "⚠"}
                              </span>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">{m.content}</div>
                    {m.role === "assistant" &&
                      m.pendingConfirmation &&
                      i === messages.length - 1 && (
                        <div className="mt-3 p-3 rounded-xl border border-primary/30 bg-primary/5">
                          <div className="flex items-center gap-2 text-xs font-medium text-primary mb-2">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Confirmation required before sending email / updating calendar
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={approveLast}
                              disabled={loading}
                              className="flex-1"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" /> Approve & execute
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={rejectLast}
                              disabled={loading}
                            >
                              <X className="w-3.5 h-3.5" /> Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                Agent is calling tools…
              </motion.div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-border/50 p-3 bg-background/50">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tell the agent what to do…"
                disabled={loading}
                className="flex-1"
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
