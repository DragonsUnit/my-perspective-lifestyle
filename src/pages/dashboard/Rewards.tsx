import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Gift, Sparkles, Trophy, Zap, CalendarCheck, Leaf, Share2, UserCheck, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";

type Wallet = { balance: number; lifetime_earned: number; lifetime_redeemed: number; tier: string };
type Reward = { id: string; title: string; description: string | null; cost_points: number; category: string; stock: number | null; active: boolean };
type Tx = { id: string; amount: number; kind: string; reason: string; created_at: string };

const TIERS = [
  { name: "bronze", min: 0, color: "from-amber-700 to-amber-500" },
  { name: "silver", min: 1000, color: "from-slate-400 to-slate-200" },
  { name: "gold", min: 5000, color: "from-yellow-500 to-yellow-300" },
  { name: "platinum", min: 15000, color: "from-primary to-accent" },
];

const EARN_ACTIONS = [
  { reason: "daily_checkin", label: "Daily check-in", points: 20, icon: CalendarCheck },
  { reason: "eco_action", label: "Log an eco action", points: 50, icon: Leaf },
  { reason: "share", label: "Share a trip", points: 30, icon: Share2 },
  { reason: "profile_complete", label: "Complete profile", points: 100, icon: UserCheck },
];

export default function Rewards() {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [w, r, t] = await Promise.all([
      supabase.from("user_points").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("rewards_catalog").select("*").eq("active", true).order("cost_points"),
      supabase.from("point_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(15),
    ]);
    setWallet((w.data as Wallet) ?? { balance: 0, lifetime_earned: 0, lifetime_redeemed: 0, tier: "bronze" });
    setRewards((r.data as Reward[]) ?? []);
    setTxs((t.data as Tx[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const earn = async (reason: string) => {
    const action = EARN_ACTIONS.find(a => a.reason === reason);
    if (!action) return;
    setBusy(reason);
    const { error } = await supabase.rpc("award_points", { _amount: action.points, _reason: reason });
    setBusy(null);
    if (error) { toast({ title: "Couldn't earn points", description: error.message, variant: "destructive" }); return; }
    toast({ title: `+${action.points} points!`, description: action.label });
    load();
  };

  const redeem = async (reward: Reward) => {
    setBusy(reward.id);
    const { data, error } = await supabase.rpc("redeem_reward", { _reward_id: reward.id });
    setBusy(null);
    if (error) { toast({ title: "Redemption failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Reward redeemed!", description: `Redemption ID: ${String(data).slice(0, 8)}` });
    load();
  };

  const currentTier = TIERS.slice().reverse().find(t => (wallet?.lifetime_earned ?? 0) >= t.min) ?? TIERS[0];
  const nextTier = TIERS.find(t => t.min > (wallet?.lifetime_earned ?? 0));
  const progress = nextTier ? Math.min(100, ((wallet?.lifetime_earned ?? 0) / nextTier.min) * 100) : 100;

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Wallet hero */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className={`relative overflow-hidden p-8 bg-gradient-to-br ${currentTier.color} text-white border-0`}>
          <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
          <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium opacity-90">
                <Trophy className="w-4 h-4" /> {currentTier.name.toUpperCase()} TIER
              </div>
              <div className="mt-2 text-6xl font-display font-bold tracking-tight">{wallet?.balance ?? 0}</div>
              <div className="text-sm opacity-80 mt-1">Aero Points available</div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><div className="opacity-70">Lifetime earned</div><div className="font-semibold text-lg">{wallet?.lifetime_earned ?? 0}</div></div>
              <div><div className="opacity-70">Redeemed</div><div className="font-semibold text-lg">{wallet?.lifetime_redeemed ?? 0}</div></div>
            </div>
          </div>
          {nextTier && (
            <div className="relative mt-6">
              <div className="flex justify-between text-xs opacity-90 mb-1">
                <span>Next: {nextTier.name}</span><span>{wallet?.lifetime_earned ?? 0} / {nextTier.min}</span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <motion.div className="h-full bg-white" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8 }} />
              </div>
            </div>
          )}
        </Card>
      </motion.div>

      {/* Earn */}
      <div>
        <h2 className="text-xl font-display font-bold mb-3 flex items-center gap-2"><Zap className="w-5 h-5 text-primary" /> Earn points</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {EARN_ACTIONS.map(a => (
            <Card key={a.reason} className="p-4 hover:shadow-lg transition-all">
              <a.icon className="w-6 h-6 text-primary mb-2" />
              <div className="text-sm font-medium">{a.label}</div>
              <div className="text-xs text-muted-foreground mb-3">+{a.points} pts</div>
              <Button size="sm" variant="outline" className="w-full" disabled={busy === a.reason} onClick={() => earn(a.reason)}>
                {busy === a.reason ? <Loader2 className="w-3 h-3 animate-spin" /> : "Claim"}
              </Button>
            </Card>
          ))}
        </div>
      </div>

      {/* Catalog */}
      <div>
        <h2 className="text-xl font-display font-bold mb-3 flex items-center gap-2"><Gift className="w-5 h-5 text-secondary" /> Redeem rewards</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rewards.map(r => {
            const can = (wallet?.balance ?? 0) >= r.cost_points;
            return (
              <Card key={r.id} className="p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <Badge variant="outline" className="text-xs">{r.category}</Badge>
                  <div className="text-sm font-bold text-primary flex items-center gap-1"><Sparkles className="w-3 h-3" />{r.cost_points}</div>
                </div>
                <div className="font-semibold">{r.title}</div>
                <div className="text-xs text-muted-foreground mt-1 flex-1">{r.description}</div>
                <Button className="mt-4" size="sm" disabled={!can || busy === r.id} onClick={() => redeem(r)}>
                  {busy === r.id ? <Loader2 className="w-3 h-3 animate-spin" /> : can ? "Redeem" : `Need ${r.cost_points - (wallet?.balance ?? 0)} more`}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Activity */}
      <div>
        <h2 className="text-xl font-display font-bold mb-3">Recent activity</h2>
        <Card className="divide-y divide-border">
          {txs.length === 0 && <div className="p-6 text-sm text-muted-foreground text-center">No activity yet — earn your first points above.</div>}
          {txs.map(t => (
            <div key={t.id} className="p-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium capitalize">{t.reason.replace(/_/g, " ")}</div>
                <div className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleString()}</div>
              </div>
              <div className={`font-bold ${t.amount > 0 ? "text-primary" : "text-secondary"}`}>{t.amount > 0 ? "+" : ""}{t.amount}</div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
