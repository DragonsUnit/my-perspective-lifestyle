import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, CloudRain, Plane, Car, Bell, CheckCircle2, Sparkles, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const kindIcon: Record<string, any> = {
  flight_delay: Plane, weather: CloudRain, driver_late: Car, checkin_shift: Bell, reroute: Car, health: Shield, nearby_tip: Sparkles,
};
const sevColor: Record<string, string> = {
  info: "border-secondary/40 bg-secondary/5",
  warn: "border-accent/40 bg-accent/5",
  critical: "border-destructive/40 bg-destructive/5",
};

const AeroGuardian = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [events, setEvents] = useState<any[]>([]);
  const [scanning, setScanning] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("guardian_events").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
    setEvents(data ?? []);
  };
  useEffect(() => { load(); }, [user]);

  // Realtime
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`guardian-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "guardian_events", filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const scan = async () => {
    setScanning(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aero-guardian`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
      });
      if (r.status === 429) { toast({ title: "Rate limit, try again shortly" }); return; }
      if (r.status === 402) { toast({ title: "AI credits exhausted", variant: "destructive" }); return; }
      if (!r.ok) { toast({ title: "Scan failed", variant: "destructive" }); return; }
      toast({ title: "Guardian sweep complete 🛡️" });
    } finally { setScanning(false); }
  };

  const resolve = async (id: string) => {
    await supabase.from("guardian_events").update({ is_resolved: true, resolved_at: new Date().toISOString(), action_taken: "Acknowledged" }).eq("id", id);
  };

  const active = events.filter((e) => !e.is_resolved);
  const resolved = events.filter((e) => e.is_resolved);

  return (
    <div className="px-4 pt-6 space-y-5 pb-6">
      <div>
        <p className="text-xs text-muted-foreground flex items-center gap-1"><Shield className="w-3 h-3" /> Trip Guardian</p>
        <h1 className="font-display text-2xl">We watch your trip so you don't have to</h1>
        <p className="text-sm text-muted-foreground mt-1">Live monitoring for delays, weather, and timing — with one-tap fixes.</p>
      </div>

      <Card className="p-4 bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 border-primary/20">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Guardian is on</p>
            <p className="text-xs text-muted-foreground">{active.length} active • {resolved.length} resolved</p>
          </div>
          <Button onClick={scan} disabled={scanning} className="rounded-xl">
            {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : "Scan now"}
          </Button>
        </div>
      </Card>

      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">Active care</h2>
        {active.length === 0 ? (
          <Card className="p-6 text-center">
            <CheckCircle2 className="w-8 h-8 mx-auto text-secondary mb-2" />
            <p className="text-sm">All clear. Aero is watching.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {active.map((e) => {
                const Icon = kindIcon[e.event_kind] ?? AlertTriangle;
                return (
                  <motion.div key={e.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -10 }}>
                    <Card className={cn("p-4 border", sevColor[e.severity] ?? sevColor.info)}>
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-card flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold">{e.title}</p>
                            <Badge variant="outline" className="text-[9px] uppercase">{e.severity}</Badge>
                          </div>
                          {e.body && <p className="text-xs text-muted-foreground">{e.body}</p>}
                          {e.suggested_action && (
                            <div className="mt-2 p-2 rounded-lg bg-card/70 border border-border/50">
                              <p className="text-[10px] uppercase text-muted-foreground mb-0.5">Suggested action</p>
                              <p className="text-xs">{e.suggested_action}</p>
                            </div>
                          )}
                          <div className="flex gap-2 mt-3">
                            <Button size="sm" variant="default" onClick={() => resolve(e.id)} className="text-xs h-8">Apply fix</Button>
                            <Button size="sm" variant="outline" onClick={() => resolve(e.id)} className="text-xs h-8">Dismiss</Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {resolved.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Recently resolved</h2>
          <div className="space-y-2">
            {resolved.slice(0, 5).map((e) => (
              <Card key={e.id} className="p-3 flex items-center gap-2 opacity-70">
                <CheckCircle2 className="w-4 h-4 text-secondary" />
                <p className="text-xs flex-1 truncate">{e.title}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AeroGuardian;
