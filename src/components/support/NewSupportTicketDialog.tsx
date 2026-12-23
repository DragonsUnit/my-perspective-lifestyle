import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { SUPPORT_CATEGORIES } from "@/lib/support";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface NewSupportTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId?: string | null;
  bookingTable?: string | null;
  initialCategory?: string | null;
  onCreated: (ticketId: string) => void;
}

export function NewSupportTicketDialog({
  open,
  onOpenChange,
  bookingId,
  bookingTable,
  initialCategory,
  onCreated,
}: NewSupportTicketDialogProps) {
  const { user } = useAuth();
  const linkedBooking = Boolean(bookingId && bookingTable);
  const [category, setCategory] = useState(
    SUPPORT_CATEGORIES.some((item) => item.value === initialCategory)
      ? initialCategory!
      : linkedBooking
        ? "payment"
        : "general",
  );
  const [subject, setSubject] = useState(
    linkedBooking ? `Help with failed booking #${bookingId!.slice(0, 8).toUpperCase()}` : "",
  );
  const [body, setBody] = useState(
    linkedBooking
      ? "My payment or booking did not complete. Please help me confirm what happened and what to do next."
      : "",
  );

  const createTicket = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in to create a support ticket.");
      const cleanSubject = subject.trim();
      const cleanBody = body.trim();
      if (cleanSubject.length < 5) throw new Error("Add a subject with at least 5 characters.");
      if (cleanBody.length < 10) throw new Error("Tell us a little more so we can help (at least 10 characters).");

      const { data, error } = await supabase
        .from("support_tickets")
        .insert({
          user_id: user.id,
          email: user.email ?? null,
          subject: cleanSubject,
          body: cleanBody,
          category,
          severity: category === "payment" ? "high" : "normal",
          booking_id: linkedBooking ? bookingId : null,
          booking_table: linkedBooking ? bookingTable : null,
          metadata: { source: linkedBooking ? "failed_booking" : "support_center" },
        })
        .select("id")
        .single();

      if (error) throw error;
      return data.id;
    },
    onSuccess: (ticketId) => {
      toast({ title: "Ticket created", description: "Your conversation with Aero Support is ready." });
      onCreated(ticketId);
    },
    onError: (error: Error) => {
      toast({ title: "Couldn't create ticket", description: error.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">How can we help?</DialogTitle>
          <DialogDescription>
            Open a private conversation with our travel support team. Replies will appear in this support center.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            createTicket.mutate();
          }}
        >
          {linkedBooking && (
            <Alert className="border-primary/25 bg-primary/5">
              <AlertCircle className="h-4 w-4 text-primary" />
              <AlertDescription className="text-sm">
                This ticket will be linked to booking <strong>#{bookingId!.slice(0, 8).toUpperCase()}</strong>.
                Our team can use that reference to investigate.
              </AlertDescription>
            </Alert>
          )}

          {createTicket.isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{createTicket.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="ticket-category">What is this about?</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="ticket-category">
                <SelectValue placeholder="Choose a topic" />
              </SelectTrigger>
              <SelectContent>
                {SUPPORT_CATEGORIES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ticket-subject">Subject</Label>
            <Input
              id="ticket-subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="For example: Payment taken but booking not confirmed"
              maxLength={160}
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="ticket-body">What happened?</Label>
              <span className="text-xs text-muted-foreground">{body.length}/5000</span>
            </div>
            <Textarea
              id="ticket-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Include what you expected, what you saw, and any error message."
              className="min-h-36 resize-y"
              maxLength={5000}
              required
            />
            <p className="text-xs text-muted-foreground">
              Never include your password or full card number.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ticket-email">Replies will be sent to</Label>
            <Input id="ticket-email" value={user?.email ?? "Your account email"} readOnly className="bg-muted/50" />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={createTicket.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={createTicket.isPending || !user} className="gap-2">
              {createTicket.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {createTicket.isPending ? "Creating ticket…" : "Create support ticket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
