import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Plane, BedDouble, Car, UtensilsCrossed, MapPin, Gift, Loader2, Clock, DollarSign, Wand2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const kindIcon: Record<string, any> = { flight: Plane, hotel: BedDouble, taxi: Car, food: UtensilsCrossed, experience: MapPin, gift: Gift };

const AeroOneFlow = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [travelers, setTravelers] = useState(1);
  const [budget, setBudget] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);
  const [activePlan, setActivePlan] = useState<any | null>(null);
  const [items, setItems] = useState<any[]>([]);

  const loadPlans = async () => {
    if (!user) return;
    const { data } = await supabase.from("trip_plans").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10);
    setPlans(data ?? []);
    if (data && data[0] && !activePlan) selectPlan(data[0]);
  };
  useEffect(() => { loadPlans(); }, [user]);

  const selectPlan = async (p: any) => {
    setActivePlan(p);
    const { data } = await supabase.from("trip_plan_items").select("*").eq("plan_id", p.id).order("sort_order");
    setItems(data ?? []);
  };

  const generate = async () => {
    if (!destination.trim()) { toast({ title: "Destination required" }); return; }
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aero-trip-flow`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ destination, startDate: startDate || null, endDate: endDate || null, travelers, budget: budget ? Number(budget) : null, notes }),
      });
      if (r.status === 429) { toast({ title: "Rate limit", description: "Try again shortly." }); return; }
      if (r.status === 402) { toast({ title: "AI credits exhausted", variant: "destructive" }); return; }
      if (!r.ok) { toast({ title: "Generation failed", variant: "destructive" }); return; }
      const j = await r.json();
      toast({ title: "Plan ready ✨", description: j.plan?.summary?.slice(0, 80) });
      await loadPlans();
      selectPlan(j.plan);
    } catch (e) {
      console.error(e);
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const acceptItem = async (id: string) => {
    await supabase.from("trip_plan_items").update({ status: "accepted" }).eq("id", id);
    setItems((prev) => prev.map((it) => it.id === id ? { ...it, status: "accepted" } : it));
  };

  return (
    <div className="px-4 pt-6 space-y-5 pb-6">
      <div>
        <p className="text-xs text-muted-foreground">One-Flow Planning</p>
        <h1 className="font-display text-2xl">Plan an entire trip in one breath</h1>
        <p className="text-sm text-muted-foreground mt-1">Flight → hotel → taxi → food → experiences, perfectly timed.</p>
      </div>

      <Card className="p-4 space-y-3 border-primary/20 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Destination</Label>
            <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Paris, Bali, Ella…" />
          </div>
          <div>
            <Label className="text-xs">Start</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">End</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Travelers</Label>
            <Input type="number" min={1} value={travelers} onChange={(e) => setTravelers(Number(e.target.value) || 1)} />
          </div>
          <div>
            <Label className="text-xs">Budget (USD)</Label>
            <Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="optional" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Anything special?</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Quiet hotel, vegetarian, late check-in…" />
          </div>
        </div>
        <Button onClick={generate} disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-primary to-accent">
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Crafting your trip…</> : <><Wand2 className="w-4 h-4 mr-2" /> Generate plan</>}
        </Button>
      </Card>

      {plans.length > 0 && (
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 scrollbar-none">
          {plans.map((p) => (
            <button key={p.id} onClick={() => selectPlan(p)}
              className={cn("shrink-0 px-3 py-1.5 rounded-full text-xs border transition-colors",
                activePlan?.id === p.id ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border/60")}>
              {p.destination}
            </button>
          ))}
        </div>
      )}

      {activePlan && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-lg">{activePlan.destination}</h2>
            <Badge variant="secondary">${activePlan.total_estimate}</Badge>
          </div>
          {activePlan.summary && <p className="text-sm text-muted-foreground mb-3">{activePlan.summary}</p>}

          <div className="relative">
            <div className="absolute left-4 top-2 bottom-2 w-px bg-border" />
            <div className="space-y-3">
              {items.map((it, i) => {
                const Icon = kindIcon[it.kind] ?? Sparkles;
                return (
                  <motion.div key={it.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="relative pl-10">
                    <div className={cn("absolute left-0 top-1 w-8 h-8 rounded-full flex items-center justify-center",
                      it.status === "accepted" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-sm font-semibold">{it.title}</p>
                        <p className="text-xs text-muted-foreground">{it.description}</p>
                        <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                          {it.scheduled_at && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(it.scheduled_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>}
                          <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{it.price}</span>
                        </div>
                      </div>
                      {it.status !== "accepted" ? (
                        <Button size="sm" variant="outline" onClick={() => acceptItem(it.id)}>Accept</Button>
                      ) : (
                        <Badge className="bg-primary/15 text-primary" variant="secondary">Accepted</Badge>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default AeroOneFlow;
