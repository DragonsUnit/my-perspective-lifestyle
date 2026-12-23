import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Clock3,
  LifeBuoy,
  Loader2,
  MessageSquareText,
  Plus,
  RefreshCw,
  Send,
  Tag,
  UserRound,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  TICKET_STATUSES,
  categoryLabel,
  isUuid,
  normalizeBookingTable,
  ticketStatusLabel,
  ticketStatusVariant,
  type SupportTicket,
  type SupportTicketMessage,
  type TicketStatus,
} from "@/lib/support";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { NewSupportTicketDialog } from "@/components/support/NewSupportTicketDialog";

const PAGE_SIZE = 20;

interface SupportInboxProps {
  admin?: boolean;
}

export function SupportInbox({ admin = false }: SupportInboxProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedStatus = searchParams.get("status");
  const status = TICKET_STATUSES.includes(requestedStatus as TicketStatus) ? requestedStatus! : "all";
  const parsedPage = Number.parseInt(searchParams.get("page") ?? "0", 10);
  const page = Number.isFinite(parsedPage) ? Math.max(0, parsedPage) : 0;
  const selectedId = isUuid(searchParams.get("ticket")) ? searchParams.get("ticket") : null;
  const linkedBookingId = isUuid(searchParams.get("booking")) ? searchParams.get("booking") : null;
  const linkedBookingTable = normalizeBookingTable(searchParams.get("table"));
  const [newTicketOpen, setNewTicketOpen] = useState(Boolean(linkedBookingId && linkedBookingTable));
  const [reply, setReply] = useState("");

  useEffect(() => {
    setReply("");
  }, [selectedId]);

  const updateParams = (updates: Record<string, string | null>) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      Object.entries(updates).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      return next;
    });
  };

  const ticketsQuery = useQuery({
    queryKey: ["support-tickets", admin ? "admin" : "traveler", user?.id, status, page],
    enabled: admin ? Boolean(user) : Boolean(user?.id),
    queryFn: async () => {
      let query = supabase
        .from("support_tickets")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      if (admin) {
        if (status !== "all") query = query.eq("status", status);
      } else {
        query = query.eq("user_id", user!.id);
        if (status !== "all") query = query.eq("status", status);
      }

      const { data, error, count } = await query;
      if (error) throw error;
      return { tickets: (data ?? []) as SupportTicket[], count: count ?? 0 };
    },
  });

  const ticketQuery = useQuery({
    queryKey: ["support-ticket", selectedId],
    enabled: Boolean(selectedId && user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("id", selectedId!)
        .maybeSingle();
      if (error) throw error;
      return data as SupportTicket | null;
    },
  });

  const messagesQuery = useQuery({
    queryKey: ["support-ticket-messages", selectedId],
    enabled: Boolean(selectedId && ticketQuery.data && user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_ticket_messages")
        .select("*")
        .eq("ticket_id", selectedId!)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      if (error) throw error;
      return (data ?? []) as SupportTicketMessage[];
    },
  });

  const replyMutation = useMutation({
    mutationFn: async ({ ticketId, body }: { ticketId: string; body: string }) => {
      if (!user) throw new Error("Your session has expired. Please sign in again.");
      const cleanBody = body.trim();
      if (!cleanBody) throw new Error("Write a reply before sending.");
      const { error } = await supabase.from("support_ticket_messages").insert({
        ticket_id: ticketId,
        author_id: user.id,
        body: cleanBody,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setReply("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["support-ticket-messages", selectedId] }),
        queryClient.invalidateQueries({ queryKey: ["support-tickets"] }),
      ]);
      toast({ title: "Reply sent" });
    },
    onError: (error: Error) => {
      toast({ title: "Couldn't send reply", description: error.message, variant: "destructive" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ ticketId, nextStatus }: { ticketId: string; nextStatus: TicketStatus }) => {
      const { error } = await supabase
        .from("support_tickets")
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq("id", ticketId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["support-ticket", selectedId] }),
        queryClient.invalidateQueries({ queryKey: ["support-tickets"] }),
      ]);
      toast({ title: "Ticket status updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Couldn't update status", description: error.message, variant: "destructive" });
    },
  });

  const tickets = ticketsQuery.data?.tickets ?? [];
  const totalTickets = ticketsQuery.data?.count ?? 0;
  const selectedTicket = ticketQuery.data;
  const hasNextPage = (page + 1) * PAGE_SIZE < totalTickets;

  const openCreatedTicket = (ticketId: string) => {
    setNewTicketOpen(false);
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      ["booking", "table", "category", "status", "page"].forEach((key) => next.delete(key));
      next.set("ticket", ticketId);
      return next;
    });
    queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
            <LifeBuoy className="h-4 w-4" />
            {admin ? "Support operations" : "Aero Care"}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
            {admin ? "Traveler support inbox" : "Help that stays with your trip"}
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            {admin
              ? "Investigate booking issues, reply directly to travelers, and keep every case moving."
              : "Link a booking, explain what went wrong, and keep every support reply in one private conversation."}
          </p>
        </div>
        {!admin && (
          <Button onClick={() => setNewTicketOpen(true)} className="shrink-0 gap-2">
            <Plus className="h-4 w-4" /> New support ticket
          </Button>
        )}
      </motion.div>

      <div className="grid items-start gap-5 lg:grid-cols-[390px_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card" aria-label="Support tickets">
          <div className="space-y-3 border-b border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">{admin ? "All tickets" : "Your tickets"}</h2>
                <p className="text-xs text-muted-foreground">{totalTickets} {totalTickets === 1 ? "conversation" : "conversations"}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => ticketsQuery.refetch()}
                disabled={ticketsQuery.isFetching}
                aria-label="Refresh support tickets"
              >
                <RefreshCw className={cn("h-4 w-4", ticketsQuery.isFetching && "animate-spin")} />
              </Button>
            </div>
            <Select
              value={status}
              onValueChange={(value) => updateParams({ status: value === "all" ? null : value, page: null, ticket: null })}
            >
              <SelectTrigger aria-label="Filter tickets by status">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {TICKET_STATUSES.map((item) => (
                  <SelectItem key={item} value={item}>{ticketStatusLabel(item)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {ticketsQuery.isError ? (
            <div className="p-4">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Tickets couldn't load</AlertTitle>
                <AlertDescription className="mt-1 space-y-3">
                  <p>{ticketsQuery.error.message}</p>
                  <Button variant="outline" size="sm" onClick={() => ticketsQuery.refetch()}>Try again</Button>
                </AlertDescription>
              </Alert>
            </div>
          ) : ticketsQuery.isPending ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-24 w-full" />)}
            </div>
          ) : tickets.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <MessageSquareText className="mx-auto h-10 w-10 text-muted-foreground/50" />
              <h3 className="mt-4 font-semibold">No tickets here</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {status !== "all" ? "Try another status filter." : admin ? "New traveler tickets will appear here." : "Create a ticket whenever you need a hand."}
              </p>
              {!admin && status === "all" && (
                <Button variant="outline" className="mt-5 gap-2" onClick={() => setNewTicketOpen(true)}>
                  <Plus className="h-4 w-4" /> Create your first ticket
                </Button>
              )}
            </div>
          ) : (
            <div className="max-h-[650px] divide-y divide-border overflow-y-auto">
              {tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => updateParams({ ticket: ticket.id })}
                  className={cn(
                    "w-full p-4 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selectedId === ticket.id && "bg-primary/5 hover:bg-primary/10",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <Badge variant={ticketStatusVariant(ticket.status)}>{ticketStatusLabel(ticket.status)}</Badge>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(ticket.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <h3 className="line-clamp-1 flex-1 font-medium">{ticket.subject}</h3>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{ticket.body || "No additional details"}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="capitalize">{categoryLabel(ticket.category)}</span>
                    <span>#{ticket.id.slice(0, 8).toUpperCase()}</span>
                    {admin && ticket.email && <span className="max-w-44 truncate">{ticket.email}</span>}
                  </div>
                </button>
              ))}
            </div>
          )}

          {totalTickets > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-border p-3">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => updateParams({ page: String(page - 1), ticket: null })}
                className="gap-1"
              >
                <ArrowLeft className="h-4 w-4" /> Previous
              </Button>
              <span className="text-xs text-muted-foreground">Page {page + 1} of {Math.max(1, Math.ceil(totalTickets / PAGE_SIZE))}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasNextPage}
                onClick={() => updateParams({ page: String(page + 1), ticket: null })}
                className="gap-1"
              >
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </section>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card" aria-label="Ticket conversation">
          {!selectedId ? (
            <EmptyConversation admin={admin} onCreate={admin ? undefined : () => setNewTicketOpen(true)} />
          ) : ticketQuery.isPending ? (
            <div className="space-y-5 p-6">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ) : ticketQuery.isError ? (
            <div className="p-6">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Conversation couldn't load</AlertTitle>
                <AlertDescription>{ticketQuery.error.message}</AlertDescription>
              </Alert>
            </div>
          ) : !selectedTicket ? (
            <div className="p-8 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-muted-foreground" />
              <h2 className="mt-4 font-semibold">Ticket not found</h2>
              <p className="mt-1 text-sm text-muted-foreground">It may have been removed, or you may not have access to it.</p>
              <Button variant="outline" className="mt-5" onClick={() => updateParams({ ticket: null })}>Back to tickets</Button>
            </div>
          ) : (
            <motion.div key={selectedTicket.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="border-b border-border p-5 md:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={ticketStatusVariant(selectedTicket.status)}>
                        {ticketStatusLabel(selectedTicket.status)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">#{selectedTicket.id.slice(0, 8).toUpperCase()}</span>
                    </div>
                    <h2 className="mt-3 break-words font-display text-xl font-bold md:text-2xl">{selectedTicket.subject}</h2>
                    {admin && (
                      <p className="mt-1 flex items-center gap-1.5 break-all text-sm text-muted-foreground">
                        <UserRound className="h-4 w-4 shrink-0" /> {selectedTicket.email || "No email supplied"}
                      </p>
                    )}
                  </div>
                  {admin && (
                    <div className="w-full shrink-0 sm:w-44">
                      <Label htmlFor="ticket-status" className="mb-2 block text-xs">Update status</Label>
                      <Select
                        value={TICKET_STATUSES.includes(selectedTicket.status as TicketStatus) ? selectedTicket.status : "open"}
                        onValueChange={(value) => statusMutation.mutate({ ticketId: selectedTicket.id, nextStatus: value as TicketStatus })}
                        disabled={statusMutation.isPending}
                      >
                        <SelectTrigger id="ticket-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TICKET_STATUSES.map((item) => (
                            <SelectItem key={item} value={item}>{ticketStatusLabel(item)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                <div className="mt-5 grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
                  <div className="flex items-center gap-2"><Tag className="h-4 w-4" />{categoryLabel(selectedTicket.category)}</div>
                  <div className="flex items-center gap-2"><CalendarClock className="h-4 w-4" />{format(new Date(selectedTicket.created_at), "MMM d, yyyy 'at' p")}</div>
                  <div className="flex items-center gap-2"><Clock3 className="h-4 w-4" />Updated {formatDistanceToNow(new Date(selectedTicket.updated_at), { addSuffix: true })}</div>
                </div>

                {selectedTicket.booking_id && (
                  <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
                    <span className="font-medium">Linked booking</span>
                    <span className="ml-2 font-mono text-xs">#{selectedTicket.booking_id.slice(0, 8).toUpperCase()}</span>
                    {selectedTicket.booking_table && <span className="ml-2 text-xs text-muted-foreground">({selectedTicket.booking_table.replace(/_/g, " ")})</span>}
                  </div>
                )}
              </div>

              <div className="max-h-[480px] min-h-64 space-y-5 overflow-y-auto bg-muted/10 p-5 md:p-6">
                <ConversationMessage
                  body={selectedTicket.body || "No additional details were provided."}
                  createdAt={selectedTicket.created_at}
                  label={admin ? "Traveler" : "You"}
                  own={!admin}
                />

                {(messagesQuery.data ?? []).map((message) => {
                  const fromTraveler = message.author_id === selectedTicket.user_id;
                  const own = message.author_id === user?.id;
                  return (
                    <ConversationMessage
                      key={message.id}
                      body={message.body}
                      createdAt={message.created_at}
                      label={admin ? (fromTraveler ? "Traveler" : own ? "You · Support" : "Aero Support") : (fromTraveler ? "You" : "Aero Support")}
                      own={own}
                      support={!fromTraveler}
                    />
                  );
                })}

                {messagesQuery.isPending && <Skeleton className="h-24 w-2/3" />}
                {messagesQuery.isError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <span>Replies couldn't load: {messagesQuery.error.message}</span>
                      <Button size="sm" variant="outline" onClick={() => messagesQuery.refetch()}>Retry</Button>
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              <div className="border-t border-border p-5 md:p-6">
                {!admin && selectedTicket.status === "closed" ? (
                  <div className="flex items-start gap-3 rounded-xl bg-muted p-4 text-sm">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="font-medium">This conversation is closed</p>
                      <p className="mt-1 text-muted-foreground">Still need help? Open a new ticket so our team can start a fresh investigation.</p>
                      <Button variant="outline" size="sm" className="mt-3" onClick={() => setNewTicketOpen(true)}>Open a new ticket</Button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      replyMutation.mutate({ ticketId: selectedTicket.id, body: reply });
                    }}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <Label htmlFor="ticket-reply">{admin ? "Reply to traveler" : "Add a reply"}</Label>
                      <span className="text-xs text-muted-foreground">{reply.length}/5000</span>
                    </div>
                    <Textarea
                      id="ticket-reply"
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      placeholder={admin ? "Write a clear update or next step for the traveler…" : "Add more details or follow up with support…"}
                      className="mt-2 min-h-28 resize-y"
                      maxLength={5000}
                      disabled={replyMutation.isPending}
                    />
                    {replyMutation.isError && <p className="mt-2 text-sm text-destructive">{replyMutation.error.message}</p>}
                    <div className="mt-3 flex justify-end">
                      <Button type="submit" disabled={!reply.trim() || replyMutation.isPending} className="gap-2">
                        {replyMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        {replyMutation.isPending ? "Sending…" : "Send reply"}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </section>
      </div>

      {!admin && newTicketOpen && (
        <NewSupportTicketDialog
          open={newTicketOpen}
          onOpenChange={setNewTicketOpen}
          bookingId={linkedBookingId}
          bookingTable={linkedBookingTable}
          initialCategory={searchParams.get("category")}
          onCreated={openCreatedTicket}
        />
      )}
    </div>
  );
}

function ConversationMessage({
  body,
  createdAt,
  label,
  own,
  support = false,
}: {
  body: string;
  createdAt: string;
  label: string;
  own: boolean;
  support?: boolean;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex", own ? "justify-end" : "justify-start")}
    >
      <div className={cn("max-w-[88%] sm:max-w-[78%]", own && "text-right")}>
        <div className={cn("mb-1.5 flex items-center gap-2 text-xs text-muted-foreground", own && "justify-end")}>
          {support && <LifeBuoy className="h-3.5 w-3.5 text-primary" />}
          <span className="font-medium">{label}</span>
          <span>{formatDistanceToNow(new Date(createdAt), { addSuffix: true })}</span>
        </div>
        <div className={cn(
          "whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-left text-sm leading-6",
          own ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border border-border bg-background",
        )}>
          {body}
        </div>
      </div>
    </motion.article>
  );
}

function EmptyConversation({ admin, onCreate }: { admin: boolean; onCreate?: () => void }) {
  return (
    <div className="flex min-h-[500px] items-center justify-center p-8 text-center">
      <div className="max-w-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
          {admin ? <CircleDot className="h-8 w-8 text-primary" /> : <LifeBuoy className="h-8 w-8 text-primary" />}
        </div>
        <h2 className="mt-5 font-display text-xl font-semibold">{admin ? "Choose a ticket to investigate" : "Your support conversation, all in one place"}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {admin
            ? "Select a traveler ticket from the inbox to read the details, reply, or update its status."
            : "Select an existing ticket or tell us what happened. Booking-linked tickets give our team the reference they need."}
        </p>
        {onCreate && <Button className="mt-5 gap-2" onClick={onCreate}><Plus className="h-4 w-4" />New support ticket</Button>}
      </div>
    </div>
  );
}
