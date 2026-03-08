import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Plus, Trash2, Loader2, Heart, Coffee, Leaf, Sun, Moon, Zap, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";

const MOODS = [
  { id: "tired", label: "Tired", emoji: "😴", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  { id: "stressed", label: "Stressed", emoji: "😰", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" },
  { id: "excited", label: "Excited", emoji: "🤩", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" },
  { id: "relaxed", label: "Relaxed", emoji: "😌", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" },
  { id: "anxious", label: "Anxious", emoji: "😟", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" },
  { id: "adventurous", label: "Adventurous", emoji: "🧭", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
  { id: "neutral", label: "Neutral", emoji: "😐", color: "bg-muted text-muted-foreground" },
];

interface Ritual {
  id: string;
  name: string;
  mood_trigger: string[];
  energy_min: number;
  energy_max: number;
  ritual_items: Record<string, any>[];
  welcome_message: string | null;
  branding_voice: string | null;
  is_active: boolean;
  usage_count: number;
  created_at: string;
}

export default function RitualBuilder() {
  const { profile } = useOutletContext<{ profile: any }>();
  const [rituals, setRituals] = useState<Ritual[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [expandedRitual, setExpandedRitual] = useState<string | null>(null);

  // Form
  const [selectedMoods, setSelectedMoods] = useState<string[]>(["tired"]);
  const [energyRange, setEnergyRange] = useState([0, 40]);
  const [brandingVoice, setBrandingVoice] = useState("warm");

  // AI-generated
  const [generatedRitual, setGeneratedRitual] = useState<any>(null);

  useEffect(() => {
    if (profile?.id) fetchRituals();
  }, [profile?.id]);

  const fetchRituals = async () => {
    const { data, error } = await supabase
      .from("welcome_rituals")
      .select("*")
      .eq("business_id", profile.id)
      .order("created_at", { ascending: false });

    if (!error) setRituals((data || []).map((d: any) => ({ ...d, ritual_items: Array.isArray(d.ritual_items) ? d.ritual_items : [] })));
    setLoading(false);
  };

  const generateRitual = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-ritual-builder", {
        body: {
          mood: selectedMoods[0] || "tired",
          energyLevel: Math.round((energyRange[0] + energyRange[1]) / 2),
          businessType: profile.business_type,
          businessName: profile.business_name,
        },
      });

      if (error) throw error;
      if (data?.ritual) {
        setGeneratedRitual(data.ritual);
        toast.success("Ritual generated! Review and save it.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate ritual");
    } finally {
      setGenerating(false);
    }
  };

  const saveRitual = async () => {
    if (!generatedRitual) return;

    try {
      const { error } = await supabase.from("welcome_rituals").insert({
        business_id: profile.id,
        name: generatedRitual.ritual_name || "Welcome Ritual",
        mood_trigger: selectedMoods,
        energy_min: energyRange[0],
        energy_max: energyRange[1],
        ritual_items: generatedRitual.ritual_items || [],
        welcome_message: generatedRitual.welcome_message,
        branding_voice: generatedRitual.branding_tone || brandingVoice,
        is_active: true,
      });

      if (error) throw error;
      toast.success("Ritual saved!");
      setGeneratedRitual(null);
      setShowForm(false);
      fetchRituals();
    } catch (err: any) {
      toast.error(err.message || "Failed to save ritual");
    }
  };

  const toggleRitual = async (id: string, active: boolean) => {
    await supabase.from("welcome_rituals").update({ is_active: !active }).eq("id", id);
    fetchRituals();
  };

  const deleteRitual = async (id: string) => {
    await supabase.from("welcome_rituals").delete().eq("id", id);
    toast.success("Ritual deleted");
    fetchRituals();
  };

  const toggleMood = (mood: string) => {
    setSelectedMoods((prev) =>
      prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Heart className="w-6 h-6 text-accent" />
            Guest Arrival Ritual Builder
          </h1>
          <p className="text-muted-foreground mt-1">
            Create mood-triggered welcome rituals for arriving guests
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2">
          <Plus className="w-4 h-4" /> New Ritual
        </Button>
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-secondary" />
                  Design a New Ritual
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Mood Triggers */}
                <div>
                  <Label className="text-sm font-semibold">Triggered by these arrival moods</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {MOODS.map((mood) => (
                      <button
                        key={mood.id}
                        onClick={() => toggleMood(mood.id)}
                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                          selectedMoods.includes(mood.id)
                            ? mood.color + " ring-2 ring-primary/50"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {mood.emoji} {mood.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Energy Range */}
                <div>
                  <Label className="text-sm font-semibold">Energy Range: {energyRange[0]}–{energyRange[1]}</Label>
                  <Slider
                    min={0}
                    max={100}
                    step={5}
                    value={energyRange}
                    onValueChange={setEnergyRange}
                    className="mt-3"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>Low Energy</span>
                    <span>High Energy</span>
                  </div>
                </div>

                {/* Branding Voice */}
                <div>
                  <Label className="text-sm font-semibold">Branding Voice</Label>
                  <Select value={brandingVoice} onValueChange={setBrandingVoice}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="warm">🌅 Warm & Gentle</SelectItem>
                      <SelectItem value="professional">💼 Professional</SelectItem>
                      <SelectItem value="playful">🎉 Playful & Fun</SelectItem>
                      <SelectItem value="spiritual">🧘 Spiritual & Mindful</SelectItem>
                      <SelectItem value="adventurous">🏔️ Adventurous</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-3">
                  <Button onClick={generateRitual} disabled={generating || selectedMoods.length === 0} className="gap-2">
                    {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Generate with AI
                  </Button>
                  <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                </div>

                {/* Generated Preview */}
                <AnimatePresence>
                  {generatedRitual && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4 p-4 rounded-xl border border-primary/20 bg-card"
                    >
                      <h3 className="font-semibold text-lg">{generatedRitual.ritual_name}</h3>

                      <div className="space-y-3">
                        {(generatedRitual.ritual_items || []).map((item: any, i: number) => (
                          <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                            <span className="text-xl">{item.emoji}</span>
                            <div className="flex-1">
                              <p className="font-medium text-sm">{item.item}</p>
                              <p className="text-xs text-muted-foreground">{item.description}</p>
                              <Badge variant="secondary" className="mt-1 text-xs">{item.timing}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <p className="text-xs text-muted-foreground mb-1">Companion Message</p>
                        <p className="text-sm italic">"{generatedRitual.welcome_message}"</p>
                      </div>

                      <div className="flex gap-2">
                        <Button onClick={saveRitual} className="gap-2">
                          <Heart className="w-4 h-4" /> Save Ritual
                        </Button>
                        <Button variant="outline" onClick={generateRitual} disabled={generating}>
                          Regenerate
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Existing Rituals */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : rituals.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Heart className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Rituals Yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first welcome ritual to delight arriving guests
            </p>
            <Button onClick={() => setShowForm(true)} className="gap-2">
              <Plus className="w-4 h-4" /> Create First Ritual
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rituals.map((ritual) => (
            <motion.div key={ritual.id} layout>
              <Card className={`transition-all ${ritual.is_active ? "" : "opacity-60"}`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Heart className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{ritual.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          {ritual.mood_trigger.map((m) => {
                            const mood = MOODS.find((mo) => mo.id === m);
                            return (
                              <span key={m} className="text-xs">
                                {mood?.emoji} {mood?.label}
                              </span>
                            );
                          })}
                          <span className="text-xs text-muted-foreground">
                            · Energy {ritual.energy_min}–{ritual.energy_max}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge variant="secondary">{ritual.usage_count} uses</Badge>
                      <Switch
                        checked={ritual.is_active}
                        onCheckedChange={() => toggleRitual(ritual.id, ritual.is_active)}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setExpandedRitual(expandedRitual === ritual.id ? null : ritual.id)}
                      >
                        {expandedRitual === ritual.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {expandedRitual === ritual.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mt-4 space-y-3"
                      >
                        <Separator />
                        <div className="space-y-2">
                          {(ritual.ritual_items as any[]).map((item: any, i: number) => (
                            <div key={i} className="flex items-start gap-3 p-2 rounded-lg bg-muted/30">
                              <span>{item.emoji}</span>
                              <div>
                                <p className="text-sm font-medium">{item.item}</p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              </div>
                              <Badge variant="outline" className="ml-auto text-xs">{item.timing}</Badge>
                            </div>
                          ))}
                        </div>
                        {ritual.welcome_message && (
                          <div className="p-3 rounded-lg bg-primary/5">
                            <p className="text-xs text-muted-foreground mb-1">Companion says:</p>
                            <p className="text-sm italic">"{ritual.welcome_message}"</p>
                          </div>
                        )}
                        <Button variant="destructive" size="sm" onClick={() => deleteRitual(ritual.id)} className="gap-1">
                          <Trash2 className="w-3 h-3" /> Delete
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
