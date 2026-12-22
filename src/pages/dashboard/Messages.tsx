import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SecureAvatarPrimitiveImage as AvatarImage } from "@/components/SecureAvatarImage";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Search,
  Send,
  MessageSquare,
  ArrowLeft,
  Plus,
  CheckCheck,
  Check,
  Sparkles,
} from "lucide-react";
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

interface Profile {
  user_id: string;
  full_name: string | null;
  email: string | null;
  avatar_url?: string | null;
}

interface DirectConversation {
  id: string;
  user_a: string;
  user_b: string;
  last_message: string | null;
  last_message_at: string | null;
  last_sender_id: string | null;
  other: Profile;
  unread: number;
}

interface DirectMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

const initials = (p: Profile) => {
  const name = p.full_name || p.email || "?";
  return name
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
};

const formatBucket = (date: Date) => {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "MMMM d, yyyy");
};

export default function Messages() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [conversations, setConversations] = useState<DirectConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [findResults, setFindResults] = useState<Profile[]>([]);
  const [finding, setFinding] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = conversations.find((c) => c.id === activeId) || null;

  /* ---------------- Load conversations ---------------- */
  const loadConversations = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);

    const { data: convs, error } = await supabase
      .from("direct_conversations")
      .select("id, user_a, user_b, last_message, last_message_at, last_sender_id")
      .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
      .order("last_message_at", { ascending: false, nullsFirst: false });

    if (error) {
      toast({ title: "Couldn't load chats", description: error.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    if (!convs || convs.length === 0) {
      setConversations([]);
      setLoading(false);
      return;
    }

    const otherIds = Array.from(
      new Set(convs.map((c) => (c.user_a === user.id ? c.user_b : c.user_a))),
    );

    const { data: profs } = await supabase
      .from("profiles")
      .select("user_id, full_name, email, avatar_url")
      .in("user_id", otherIds);

    const profMap = new Map<string, Profile>();
    (profs || []).forEach((p) => profMap.set(p.user_id, p as Profile));

    // Unread counts per conversation
    const { data: unreadRows } = await supabase
      .from("direct_messages")
      .select("conversation_id")
      .eq("receiver_id", user.id)
      .eq("is_read", false);

    const unreadMap = new Map<string, number>();
    (unreadRows || []).forEach((r: any) => {
      unreadMap.set(r.conversation_id, (unreadMap.get(r.conversation_id) || 0) + 1);
    });

    const enriched: DirectConversation[] = convs.map((c) => {
      const otherId = c.user_a === user.id ? c.user_b : c.user_a;
      const other =
        profMap.get(otherId) ||
        ({ user_id: otherId, full_name: "Aero traveler", email: null } as Profile);
      return {
        ...c,
        other,
        unread: unreadMap.get(c.id) || 0,
      };
    });

    setConversations(enriched);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  /* ---------------- Realtime: incoming messages ---------------- */
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`dm-inbox-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "direct_messages" },
        (payload) => {
          const msg = payload.new as DirectMessage;
          if (msg.sender_id !== user.id && msg.receiver_id !== user.id) return;
          if (msg.conversation_id === activeId) {
            setMessages((prev) => [...prev, msg]);
            // Mark read instantly if open
            if (msg.receiver_id === user.id) {
              supabase
                .from("direct_messages")
                .update({ is_read: true })
                .eq("id", msg.id)
                .then(() => {});
            }
          }
          // Refresh inbox so previews & unread counts update
          loadConversations();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, activeId, loadConversations]);

  /* ---------------- Open from ?to= or ?conversation= ---------------- */
  useEffect(() => {
    const convParam = params.get("conversation");
    if (convParam && conversations.find((c) => c.id === convParam)) {
      setActiveId(convParam);
    }
  }, [params, conversations]);

  useEffect(() => {
    const toUser = params.get("to");
    if (!toUser || !user?.id || toUser === user.id) return;
    (async () => {
      const { data, error } = await supabase.rpc("get_or_create_direct_conversation", {
        _other_user: toUser,
      });
      if (error) {
        toast({ title: "Couldn't open chat", description: error.message, variant: "destructive" });
        return;
      }
      params.delete("to");
      params.set("conversation", data as string);
      setParams(params, { replace: true });
      await loadConversations();
      setActiveId(data as string);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, user?.id]);

  /* ---------------- Load messages on conversation change ---------------- */
  useEffect(() => {
    if (!activeId || !user?.id) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("direct_messages")
        .select("*")
        .eq("conversation_id", activeId)
        .order("created_at", { ascending: true });
      if (cancelled) return;
      if (error) {
        toast({ title: "Couldn't load messages", description: error.message, variant: "destructive" });
        return;
      }
      setMessages((data || []) as DirectMessage[]);

      // Mark all incoming as read
      const unreadIds = (data || [])
        .filter((m: any) => m.receiver_id === user.id && !m.is_read)
        .map((m: any) => m.id);
      if (unreadIds.length > 0) {
        await supabase.from("direct_messages").update({ is_read: true }).in("id", unreadIds);
        loadConversations();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeId, user?.id, loadConversations]);

  /* ---------------- Auto-scroll on new messages ---------------- */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
  }, [messages, activeId]);

  /* ---------------- Send ---------------- */
  const handleSend = async () => {
    if (!input.trim() || !active || !user?.id || sending) return;
    setSending(true);
    const content = input.trim();
    setInput("");
    const receiverId = active.other.user_id;

    const { error } = await supabase.from("direct_messages").insert({
      conversation_id: active.id,
      sender_id: user.id,
      receiver_id: receiverId,
      content,
    });
    setSending(false);
    if (error) {
      setInput(content);
      toast({ title: "Couldn't send", description: error.message, variant: "destructive" });
    }
  };

  /* ---------------- New conversation: search profiles ---------------- */
  useEffect(() => {
    if (!newOpen) return;
    const q = findQuery.trim();
    if (q.length < 2) {
      setFindResults([]);
      return;
    }
    let cancelled = false;
    setFinding(true);
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, full_name, email, avatar_url")
        .or(`full_name.ilike.%${q}%,email.ilike.%${q}%`)
        .neq("user_id", user?.id || "")
        .limit(10);
      if (cancelled) return;
      setFindResults((data || []) as Profile[]);
      setFinding(false);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [findQuery, newOpen, user?.id]);

  const startConversation = async (other: Profile) => {
    if (!user?.id) return;
    const { data, error } = await supabase.rpc("get_or_create_direct_conversation", {
      _other_user: other.user_id,
    });
    if (error) {
      toast({ title: "Couldn't start chat", description: error.message, variant: "destructive" });
      return;
    }
    setNewOpen(false);
    setFindQuery("");
    await loadConversations();
    setActiveId(data as string);
  };

  /* ---------------- Render ---------------- */
  const filteredConvs = conversations.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (c.other.full_name || "").toLowerCase().includes(q) ||
      (c.other.email || "").toLowerCase().includes(q) ||
      (c.last_message || "").toLowerCase().includes(q)
    );
  });

  // Group messages by day
  const grouped: { label: string; items: DirectMessage[] }[] = [];
  messages.forEach((m) => {
    const label = formatBucket(new Date(m.created_at));
    const last = grouped[grouped.length - 1];
    if (last && last.label === label) last.items.push(m);
    else grouped.push({ label, items: [m] });
  });

  return (
    <div className="h-[calc(100vh-8rem)] min-h-[600px] flex flex-col">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-primary" />
            Messages
          </h1>
          <p className="text-sm text-muted-foreground">Real-time chats with travelers in your network.</p>
        </div>
        <Dialog open={newOpen} onOpenChange={setNewOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full gap-2">
              <Plus className="w-4 h-4" /> New chat
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" /> Start a conversation
              </DialogTitle>
            </DialogHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                autoFocus
                placeholder="Search by name or email…"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1">
              {finding && <p className="text-xs text-muted-foreground p-2">Searching…</p>}
              {!finding && findQuery.length >= 2 && findResults.length === 0 && (
                <p className="text-xs text-muted-foreground p-2">No travelers found.</p>
              )}
              {findResults.map((p) => (
                <button
                  key={p.user_id}
                  onClick={() => startConversation(p)}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-muted/60 transition-colors text-left"
                >
                  <Avatar className="w-9 h-9">
                    {p.avatar_url && <AvatarImage src={p.avatar_url} />}
                    <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-xs">
                      {initials(p)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {p.full_name || "Aero traveler"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                  </div>
                </button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-[320px_1fr] gap-4 min-h-0">
        {/* Sidebar */}
        <aside
          className={cn(
            "flex-col rounded-2xl border border-border bg-card/50 backdrop-blur min-h-0 overflow-hidden",
            active ? "hidden md:flex" : "flex",
          )}
        >
          <div className="p-3 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search chats"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>
          <ScrollArea className="flex-1">
            <ul className="p-2 space-y-1">
              {loading && <li className="p-3 text-xs text-muted-foreground">Loading…</li>}
              {!loading && filteredConvs.length === 0 && (
                <li className="p-6 text-center text-sm text-muted-foreground">
                  No conversations yet. Start one!
                </li>
              )}
              {filteredConvs.map((c) => {
                const isActive = c.id === activeId;
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => setActiveId(c.id)}
                      className={cn(
                        "w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors",
                        isActive ? "bg-primary/10" : "hover:bg-muted/60",
                      )}
                    >
                      <Avatar className="w-10 h-10 shrink-0">
                        {c.other.avatar_url && <AvatarImage src={c.other.avatar_url} />}
                        <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-xs">
                          {initials(c.other)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {c.other.full_name || c.other.email || "Aero traveler"}
                          </p>
                          {c.last_message_at && (
                            <span className="text-[10px] text-muted-foreground shrink-0">
                              {formatDistanceToNow(new Date(c.last_message_at), { addSuffix: false })}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-muted-foreground truncate">
                            {c.last_message || "Say hello 👋"}
                          </p>
                          {c.unread > 0 && (
                            <Badge className="h-5 min-w-5 px-1.5 rounded-full text-[10px]">
                              {c.unread}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        </aside>

        {/* Thread */}
        <section
          className={cn(
            "rounded-2xl border border-border bg-card/50 backdrop-blur flex-col min-h-0 overflow-hidden",
            active ? "flex" : "hidden md:flex",
          )}
        >
          {!active ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-3">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                <MessageSquare className="w-7 h-7 text-primary" />
              </div>
              <p className="font-medium text-foreground">Pick a conversation</p>
              <p className="text-sm text-muted-foreground max-w-sm">
                Or start a new one — message any traveler in real time.
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <header className="flex items-center gap-3 p-4 border-b border-border">
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setActiveId(null)}
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                <Avatar className="w-10 h-10">
                  {active.other.avatar_url && <AvatarImage src={active.other.avatar_url} />}
                  <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-xs">
                    {initials(active.other)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">
                    {active.other.full_name || active.other.email || "Aero traveler"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{active.other.email}</p>
                </div>
              </header>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                <AnimatePresence initial={false}>
                  {grouped.map((g) => (
                    <div key={g.label} className="space-y-2">
                      <div className="flex items-center justify-center">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">
                          {g.label}
                        </span>
                      </div>
                      {g.items.map((m) => {
                        const mine = m.sender_id === user?.id;
                        return (
                          <motion.div
                            key={m.id}
                            initial={{ opacity: 0, y: 6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.18 }}
                            className={cn("flex", mine ? "justify-end" : "justify-start")}
                          >
                            <div
                              className={cn(
                                "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                                mine
                                  ? "bg-gradient-to-br from-primary to-accent text-primary-foreground rounded-br-sm"
                                  : "bg-muted text-foreground rounded-bl-sm",
                              )}
                            >
                              <p className="whitespace-pre-wrap break-words">{m.content}</p>
                              <div
                                className={cn(
                                  "mt-1 flex items-center gap-1 text-[10px]",
                                  mine ? "text-primary-foreground/80 justify-end" : "text-muted-foreground",
                                )}
                              >
                                <span>{format(new Date(m.created_at), "HH:mm")}</span>
                                {mine &&
                                  (m.is_read ? (
                                    <CheckCheck className="w-3 h-3" />
                                  ) : (
                                    <Check className="w-3 h-3" />
                                  ))}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Composer */}
              <div className="p-3 border-t border-border bg-background/40">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Write a message…"
                    className="rounded-full"
                    disabled={sending}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="rounded-full shrink-0"
                    disabled={sending || !input.trim()}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
