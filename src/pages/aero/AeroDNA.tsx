import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Sparkles, Heart, Brain, Save, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

const ROOM_OPTIONS = ["Quiet", "High floor", "Sea view", "Garden view", "King bed", "Twin beds", "Suite"];
const FOOD_OPTIONS = ["Vegetarian", "Vegan", "Gluten-free", "Spicy", "Local cuisine", "Light meals"];
const PACE_OPTIONS = ["Relaxed", "Balanced", "Adventurous"];
const MOOD_OPTIONS = ["Calm", "Curious", "Romantic", "Energetic"];

const Toggle = ({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) => (
  <button onClick={onClick} className={`text-xs px-3 py-1.5 rounded-full border transition-all ${active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border/60 hover:border-primary/40"}`}>
    {label}
  </button>
);

const AeroDNA = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dna, setDna] = useState<any>({
    room_pref: { tags: [] },
    noise_sensitivity: 3,
    pillow_pref: "medium",
    bed_pref: "King",
    temp_pref: "20°C",
    food_pref: { tags: [] },
    driver_pref: { vibe: "Calm", chat: "Friendly" },
    music_pref: { genre: "" },
    budget_band: "mid",
    pace: "Balanced",
    default_mood: "Calm",
    loved_stays: [],
    notes: "",
  });
  const [memories, setMemories] = useState<any[]>([]);
  const [newLoved, setNewLoved] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: d }, { data: m }] = await Promise.all([
        supabase.from("travel_dna").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("user_memory").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(20),
      ]);
      if (d) setDna({ ...dna, ...d });
      setMemories(m ?? []);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const toggleTag = (key: "room_pref" | "food_pref", tag: string) => {
    setDna((prev: any) => {
      const tags = prev[key]?.tags ?? [];
      return { ...prev, [key]: { ...prev[key], tags: tags.includes(tag) ? tags.filter((t: string) => t !== tag) : [...tags, tag] } };
    });
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("travel_dna").upsert({ ...dna, user_id: user.id }, { onConflict: "user_id" });
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else toast({ title: "DNA saved 🧬", description: "Aero will personalize every future booking." });
    setSaving(false);
  };

  const addLoved = () => {
    if (!newLoved.trim()) return;
    setDna({ ...dna, loved_stays: [...(dna.loved_stays ?? []), newLoved.trim()] });
    setNewLoved("");
  };
  const removeLoved = (i: number) => setDna({ ...dna, loved_stays: dna.loved_stays.filter((_: any, idx: number) => idx !== i) });

  if (loading) return <div className="p-6 text-center text-sm text-muted-foreground">Loading your DNA…</div>;

  return (
    <div className="px-4 pt-6 space-y-5 pb-6">
      <div>
        <p className="text-xs text-muted-foreground flex items-center gap-1"><Brain className="w-3 h-3" /> Travel DNA</p>
        <h1 className="font-display text-2xl">Your traveler self, remembered</h1>
        <p className="text-sm text-muted-foreground mt-1">Aero uses this to make every future trip feel made for you.</p>
      </div>

      <Card className="p-4 space-y-4">
        <div>
          <Label className="text-xs">Room preferences</Label>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {ROOM_OPTIONS.map((r) => <Toggle key={r} label={r} active={dna.room_pref?.tags?.includes(r)} onClick={() => toggleTag("room_pref", r)} />)}
          </div>
        </div>

        <div>
          <Label className="text-xs">Noise sensitivity: {dna.noise_sensitivity}/5</Label>
          <Slider value={[dna.noise_sensitivity]} min={1} max={5} step={1} onValueChange={(v) => setDna({ ...dna, noise_sensitivity: v[0] })} className="mt-2" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Pillow</Label>
            <Input value={dna.pillow_pref ?? ""} onChange={(e) => setDna({ ...dna, pillow_pref: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs">Bed</Label>
            <Input value={dna.bed_pref ?? ""} onChange={(e) => setDna({ ...dna, bed_pref: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs">Temp</Label>
            <Input value={dna.temp_pref ?? ""} onChange={(e) => setDna({ ...dna, temp_pref: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs">Budget band</Label>
            <Input value={dna.budget_band ?? ""} onChange={(e) => setDna({ ...dna, budget_band: e.target.value })} />
          </div>
        </div>
      </Card>

      <Card className="p-4 space-y-3">
        <Label className="text-xs">Food taste</Label>
        <div className="flex flex-wrap gap-1.5">
          {FOOD_OPTIONS.map((r) => <Toggle key={r} label={r} active={dna.food_pref?.tags?.includes(r)} onClick={() => toggleTag("food_pref", r)} />)}
        </div>
      </Card>

      <Card className="p-4 space-y-3">
        <Label className="text-xs">Pace</Label>
        <div className="flex gap-1.5 flex-wrap">{PACE_OPTIONS.map((p) => <Toggle key={p} label={p} active={dna.pace === p} onClick={() => setDna({ ...dna, pace: p })} />)}</div>
        <Label className="text-xs">Default mood</Label>
        <div className="flex gap-1.5 flex-wrap">{MOOD_OPTIONS.map((m) => <Toggle key={m} label={m} active={dna.default_mood === m} onClick={() => setDna({ ...dna, default_mood: m })} />)}</div>
      </Card>

      <Card className="p-4 space-y-3">
        <Label className="text-xs flex items-center gap-1"><Heart className="w-3 h-3 text-accent" /> Loved stays (Memory Recall)</Label>
        <div className="flex flex-wrap gap-1.5">
          {(dna.loved_stays ?? []).map((s: string, i: number) => (
            <Badge key={i} variant="secondary" className="gap-1">{s}<button onClick={() => removeLoved(i)}><X className="w-3 h-3" /></button></Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={newLoved} onChange={(e) => setNewLoved(e.target.value)} placeholder="Hotel Gangaramaya — room 412" onKeyDown={(e) => e.key === "Enter" && addLoved()} />
          <Button size="icon" variant="outline" onClick={addLoved}><Plus className="w-4 h-4" /></Button>
        </div>
      </Card>

      <Card className="p-4 space-y-2">
        <Label className="text-xs">Notes for Aero</Label>
        <Textarea rows={3} value={dna.notes ?? ""} onChange={(e) => setDna({ ...dna, notes: e.target.value })} placeholder="I prefer late check-ins, no early wake-ups…" />
      </Card>

      {memories.length > 0 && (
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Sparkles className="w-3 h-3 text-secondary" /> What Aero has learned</p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {memories.map((m) => (
              <div key={m.id} className="text-xs flex justify-between gap-2">
                <span className="text-muted-foreground">{m.kind} · {m.key}</span>
                <span className="font-mono truncate max-w-[55%]">{JSON.stringify(m.value)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="sticky bottom-24">
        <Button onClick={save} disabled={saving} className="w-full rounded-xl h-12 bg-gradient-to-r from-primary to-accent shadow-lg">
          {saving ? "Saving…" : <><Save className="w-4 h-4 mr-2" /> Save my DNA</>}
        </Button>
      </motion.div>
    </div>
  );
};

export default AeroDNA;
