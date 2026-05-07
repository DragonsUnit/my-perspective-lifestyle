import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCcw, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  bookingType: "hotel" | "ride" | "food" | "flight" | "experience";
  bookingId?: string;
  bookingReference?: string;
  totalAmount: number;
  travelDate?: string;
}

export const CancellationAssistantDialog = ({ open, onOpenChange, bookingType, bookingId, bookingReference, totalAmount, travelDate }: Props) => {
  const { toast } = useToast();
  const [step, setStep] = useState<"reason" | "preview" | "done">("reason");
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const fetchPreview = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aero-cancellation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ action: "preview", bookingType, bookingId, bookingReference, totalAmount, travelDate, reason }),
      });
      if (!r.ok) { toast({ title: "Could not compute", variant: "destructive" }); return; }
      const j = await r.json();
      setPreview(j);
      setStep("preview");
    } finally { setLoading(false); }
  };

  const confirm = async () => {
    setConfirming(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aero-cancellation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ action: "confirm", bookingType, bookingId, bookingReference, totalAmount, reason }),
      });
      if (!r.ok) { toast({ title: "Cancellation failed", variant: "destructive" }); return; }
      setStep("done");
    } finally { setConfirming(false); }
  };

  const close = () => { onOpenChange(false); setTimeout(() => { setStep("reason"); setPreview(null); setReason(""); }, 300); };

  return (
    <Dialog open={open} onOpenChange={(v) => v ? onOpenChange(v) : close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCcw className="w-4 h-4 text-primary" /> Cancellation Assistant
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {step === "reason" && (
            <motion.div key="reason" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <p className="text-sm text-muted-foreground">Tell us briefly why — Aero will compute the fairest refund and suggest alternatives.</p>
              <div>
                <Label className="text-xs">Reason (optional)</Label>
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Plans changed, weather, illness…" />
              </div>
              <Button onClick={fetchPreview} disabled={loading} className="w-full">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Show penalty & options"}
              </Button>
            </motion.div>
          )}

          {step === "preview" && preview && (
            <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <Card className="p-3 bg-gradient-to-br from-primary/5 to-secondary/5">
                <div className="flex justify-between text-sm"><span>Original</span><span className="font-mono">${totalAmount}</span></div>
                <div className="flex justify-between text-sm text-destructive"><span>Penalty</span><span className="font-mono">-${preview.penalty_amount}</span></div>
                <div className="flex justify-between font-semibold mt-1 pt-1 border-t"><span>Refund</span><span className="font-mono text-primary">${preview.refund_amount}</span></div>
                <Badge variant="secondary" className="mt-2 text-[10px]">{preview.policy} · {preview.days_until}d to trip</Badge>
              </Card>

              {preview.alternatives?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Better alternatives</p>
                  <div className="space-y-1.5">
                    {preview.alternatives.map((a: any, i: number) => (
                      <Card key={i} className="p-2.5">
                        <p className="text-xs font-semibold">{a.title}</p>
                        <p className="text-[10px] text-muted-foreground">{a.reason}</p>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={close}>Keep booking</Button>
                <Button variant="destructive" onClick={confirm} disabled={confirming}>
                  {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm cancel"}
                </Button>
              </DialogFooter>
            </motion.div>
          )}

          {step === "done" && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6 space-y-2">
              <CheckCircle2 className="w-12 h-12 text-secondary mx-auto" />
              <p className="font-display text-lg">Cancelled & refunded</p>
              <p className="text-sm text-muted-foreground">Your refund is processing — you'll see it shortly.</p>
              <Button onClick={close} className="mt-3">Done</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};
