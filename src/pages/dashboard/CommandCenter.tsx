import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  Send, Bot, User, Hotel, UtensilsCrossed, Car, ShoppingBag,
  Shield, ChevronRight, Loader2, Sparkles, Globe, Terminal,
  Lock, Unlock, AlertTriangle, CheckCircle2, XCircle,
  Zap, ExternalLink, Music, Video, BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  toolResults?: ToolResult[];
  pendingAction?: PendingAction | null;
}

interface ToolResult {
  tool: string;
  args: any;
  result: any;
}

interface PendingAction {
  tool: string;
  args: any;
  description: string;
  severity: "safe" | "moderate" | "destructive";
}

interface AppPermission {
  id: string;
  name: string;
  icon: any;
  enabled: boolean;
  color: string;
  actions: string[];
}

const defaultPermissions: AppPermission[] = [
  { id: "hotels", name: "Hotels", icon: Hotel, enabled: true, color: "from-blue-500 to-blue-600", actions: ["search", "book", "cancel", "track"] },
  { id: "food", name: "Food & Dining", icon: UtensilsCrossed, enabled: true, color: "from-orange-500 to-red-500", actions: ["search", "order", "track", "review"] },
  { id: "rides", name: "Rides", icon: Car, enabled: true, color: "from-green-500 to-emerald-600", actions: ["search", "book", "track", "rate"] },
  { id: "shopping", name: "E-Commerce", icon: ShoppingBag, enabled: false, color: "from-purple-500 to-pink-500", actions: ["search", "add_cart", "purchase"] },
  { id: "external_music", name: "Music (Spotify)", icon: Music, enabled: false, color: "from-green-400 to-green-600", actions: ["play", "search", "playlist"] },
  { id: "external_video", name: "Video (YouTube)", icon: Video, enabled: false, color: "from-red-500 to-red-600", actions: ["search", "play"] },
  { id: "external_travel", name: "Booking.com", icon: Globe, enabled: false, color: "from-blue-600 to-blue-800", actions: ["search", "compare"] },
];

const severityConfig = {
  safe: { icon: CheckCircle2, color: "text-green-500", bg: "bg-green-500/10 border-green-500/20", label: "Safe Action" },
  moderate: { icon: AlertTriangle, color: "text-yellow-500", bg: "bg-yellow-500/10 border-yellow-500/20", label: "Requires Confirmation" },
  destructive: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10 border-red-500/20", label: "Destructive Action" },
};

export default function CommandCenter() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Welcome to **Command Center** 🎛️\n\nI'm your multi-app agent. I can control Hotels, Food, Rides, and more — all from here. I'll ask permission before taking any important actions.\n\nWhat would you like me to do?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [permissions, setPermissions] = useState<AppPermission[]>(defaultPermissions);
  const [showPermissions, setShowPermissions] = useState(false);
  const [activeTools, setActiveTools] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const togglePermission = (id: string) => {
    setPermissions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const handleConsent = async (messageId: string, approved: boolean) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId || !m.pendingAction) return m;
        return {
          ...m,
          pendingAction: null,
          content: m.content + (approved
            ? "\n\n✅ **Approved** — executing action..."
            : "\n\n❌ **Denied** — action cancelled."),
        };
      })
    );

    if (approved) {
      const msg = messages.find((m) => m.id === messageId);
      if (msg?.pendingAction) {
        await sendMessage(`Execute the approved action: ${msg.pendingAction.tool} with ${JSON.stringify(msg.pendingAction.args)}`, true);
      }
    }
  };

  const sendMessage = useCallback(async (text: string, isSystem = false) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: isSystem ? "system" : "user",
      content: text,
      timestamp: new Date(),
    };

    if (!isSystem) {
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
    }

    setLoading(true);
    setActiveTools([]);

    try {
      const enabledApps = permissions.filter((p) => p.enabled).map((p) => p.id);
      const history = messages
        .filter((m) => m.role !== "system")
        .slice(-20)
        .map((m) => ({ role: m.role, content: m.content }));

      if (!isSystem) {
        history.push({ role: "user", content: text });
      }

      const { data, error } = await supabase.functions.invoke("ai-command-center", {
        body: {
          messages: history,
          userId: user?.id,
          enabledApps,
          permissions: permissions.filter((p) => p.enabled).map((p) => ({
            id: p.id,
            actions: p.actions,
          })),
        },
      });

      if (error) throw error;

      // Track which tools were used
      if (data.toolResults?.length) {
        setActiveTools(data.toolResults.map((t: ToolResult) => t.tool));
      }

      // Handle navigation
      if (data.toolResults) {
        for (const tr of data.toolResults) {
          if (tr.tool === "navigate_app" && tr.result?.route) {
            setTimeout(() => navigate(tr.result.route), 1500);
          }
        }
      }

      // Check for pending consent actions
      const pendingAction = data.pendingAction || null;

      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.message || "I processed your request.",
        timestamp: new Date(),
        toolResults: data.toolResults,
        pendingAction,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `Something went wrong: ${err.message || "Unknown error"}`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [loading, messages, permissions, user?.id, navigate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const enabledCount = permissions.filter((p) => p.enabled).length;

  return (
    <div className="h-[calc(100vh-7rem)] flex gap-4">
      {/* Main Chat */}
      <div className="flex-1 flex flex-col min-w-0 bg-card rounded-2xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-gradient-to-r from-primary/5 to-accent/5">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Terminal className="w-5 h-5 text-primary-foreground" />
              </div>
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-card"
              />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-sm">Command Center</h2>
              <p className="text-[11px] text-muted-foreground">
                {enabledCount} app{enabledCount !== 1 ? "s" : ""} connected
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeTools.length > 0 && (
              <div className="flex gap-1">
                {activeTools.slice(0, 3).map((t) => (
                  <Badge key={t} variant="secondary" className="text-[10px] px-1.5 py-0.5">
                    <Zap className="w-2.5 h-2.5 mr-1" />
                    {t.replace(/_/g, " ")}
                  </Badge>
                ))}
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPermissions(!showPermissions)}
              className="gap-1.5 rounded-full text-xs"
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Permissions</span>
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4 max-w-3xl mx-auto">
            <AnimatePresence mode="popLayout">
              {messages.filter((m) => m.role !== "system").map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className={cn(
                    "flex gap-3",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 mt-0.5">
                      <img src={logo} alt="" className="w-5 h-5 rounded" />
                    </div>
                  )}
                  <div className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-3 text-sm",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-muted rounded-bl-md"
                  )}>
                    <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-1.5 [&>p:last-child]:mb-0 whitespace-pre-wrap">
                      {renderMarkdown(msg.content)}
                    </div>

                    {/* Tool results */}
                    {msg.toolResults && msg.toolResults.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {msg.toolResults.map((tr, i) => (
                          <div key={i} className="flex items-center gap-2 text-[11px] px-2.5 py-1.5 rounded-lg bg-background/50 border border-border/50">
                            <Zap className="w-3 h-3 text-accent" />
                            <span className="font-medium text-muted-foreground">
                              {tr.tool.replace(/_/g, " ")}
                            </span>
                            {tr.result?.action === "navigate" && (
                              <Badge variant="outline" className="text-[9px] ml-auto gap-1">
                                <ExternalLink className="w-2.5 h-2.5" />
                                Navigating
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Consent dialog */}
                    {msg.pendingAction && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={cn("mt-3 p-3 rounded-xl border", severityConfig[msg.pendingAction.severity].bg)}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {(() => {
                            const Icon = severityConfig[msg.pendingAction.severity].icon;
                            return <Icon className={cn("w-4 h-4", severityConfig[msg.pendingAction.severity].color)} />;
                          })()}
                          <span className="text-xs font-semibold">
                            {severityConfig[msg.pendingAction.severity].label}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mb-3">
                          {msg.pendingAction.description}
                        </p>
                        <div className="flex gap-2">
                          <Button size="sm" variant="default" className="text-xs h-7" onClick={() => handleConsent(msg.id, true)}>
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Approve
                          </Button>
                          <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => handleConsent(msg.id, false)}>
                            <XCircle className="w-3 h-3 mr-1" />
                            Deny
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4 text-muted-foreground" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
                  <img src={logo} alt="" className="w-5 h-5 rounded" />
                </div>
                <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Processing across apps...</span>
                </div>
              </motion.div>
            )}
          </div>
        </ScrollArea>

        {/* Quick actions */}
        <div className="px-4 py-2 flex gap-2 overflow-x-auto scrollbar-none">
          {[
            "Find me a hotel in Bali",
            "Order food nearby",
            "Book a ride to the airport",
            "Show my bookings",
          ].map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground transition-colors border border-border/50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="p-3 border-t border-border">
          <div className="flex gap-2 items-end max-w-3xl mx-auto">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tell me what to do across your apps..."
              rows={1}
              className="flex-1 resize-none bg-muted rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground/60 min-h-[44px] max-h-[120px]"
            />
            <Button
              size="icon"
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="rounded-xl h-[44px] w-[44px] shrink-0"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Permissions Panel */}
      <AnimatePresence>
        {showPermissions && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 320, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="bg-card rounded-2xl border border-border overflow-hidden flex flex-col shrink-0"
          >
            <div className="p-4 border-b border-border">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                App Permissions
              </h3>
              <p className="text-[11px] text-muted-foreground mt-1">
                Control which apps the agent can access
              </p>
            </div>
            <ScrollArea className="flex-1 p-3">
              <div className="space-y-2">
                {permissions.map((perm) => (
                  <motion.div
                    key={perm.id}
                    layout
                    className={cn(
                      "p-3 rounded-xl border transition-colors",
                      perm.enabled
                        ? "bg-muted/30 border-border"
                        : "bg-muted/10 border-border/50 opacity-60"
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br",
                          perm.color
                        )}>
                          <perm.icon className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">{perm.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {perm.enabled ? (
                              <span className="flex items-center gap-1">
                                <Unlock className="w-2.5 h-2.5" /> Enabled
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" /> Disabled
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={perm.enabled}
                        onCheckedChange={() => togglePermission(perm.id)}
                      />
                    </div>
                    {perm.enabled && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {perm.actions.map((a) => (
                          <Badge key={a} variant="outline" className="text-[9px] px-1.5 py-0 h-5">
                            {a}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {perm.id.startsWith("external_") && !perm.enabled && (
                      <p className="text-[10px] text-muted-foreground/60 mt-1 italic">
                        Requires API key setup
                      </p>
                    )}
                  </motion.div>
                ))}
              </div>

              <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/10">
                <h4 className="text-[11px] font-bold text-foreground mb-1 flex items-center gap-1.5">
                  <Shield className="w-3 h-3 text-primary" />
                  Consent Policy
                </h4>
                <ul className="text-[10px] text-muted-foreground space-y-1">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-2.5 h-2.5 text-green-500" />
                    Search & browse — automatic
                  </li>
                  <li className="flex items-center gap-1.5">
                    <AlertTriangle className="w-2.5 h-2.5 text-yellow-500" />
                    Bookings & orders — ask first
                  </li>
                  <li className="flex items-center gap-1.5">
                    <XCircle className="w-2.5 h-2.5 text-red-500" />
                    Cancellations & payments — always confirm
                  </li>
                </ul>
              </div>
            </ScrollArea>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function renderMarkdown(text: string) {
  return text.split("\n").map((line, i) => {
    let processed = line
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/`(.*?)`/g, '<code class="px-1 py-0.5 rounded bg-background/50 text-xs">$1</code>');
    if (line.startsWith("### ")) processed = `<h3 class="text-base font-bold mt-2">${line.slice(4)}</h3>`;
    else if (line.startsWith("## ")) processed = `<h2 class="text-lg font-bold mt-2">${line.slice(3)}</h2>`;
    else if (line.startsWith("- ")) processed = `<li class="ml-3">${processed.slice(2)}</li>`;
    return <span key={i} dangerouslySetInnerHTML={{ __html: processed + (i < text.split("\n").length - 1 ? "<br/>" : "") }} />;
  });
}
