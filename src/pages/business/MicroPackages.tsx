import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Zap, TrendingUp, Eye, MousePointer, Plus, Sparkles, Volume2, Trash2 } from "lucide-react";

interface ContextType { user: any; profile: any; }

interface MicroPackage {
  id: string;
  title: string;
  description: string | null;
  mood_trigger: string[];
  price: number;
  currency: string;
  duration_minutes: number | null;
  is_active: boolean;
  suggested_script: string | null;
  total_impressions: number;
  total_conversions: number;
  created_at: string;
}

const moodOptions = ["relaxed", "tired", "excited", "adventurous", "stressed", "neutral"];

export default function MicroPackages() {
  const { profile } = useOutletContext<ContextType>();
  const [packages, setPackages] = useState<MicroPackage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", moods: [] as string[], price: "", duration: "", script: "" });

  useEffect(() => {
    if (profile?.id) fetchPackages();
  }, [profile?.id]);

  const fetchPackages = async () => {
    setIsLoading(true);
    const { data } = await supabase
      .from("micro_packages")
      .select("*")
      .eq("business_id", profile.id)
      .order("created_at", { ascending: false });
    if (data) setPackages(data as MicroPackage[]);
    setIsLoading(false);
  };

  const handleCreate = async () => {
    if (!form.title) { toast.error("Title is required"); return; }
    const { error } = await supabase.from("micro_packages").insert({
      business_id: profile.id,
      title: form.title,
      description: form.description || null,
      mood_trigger: form.moods,
      price: parseFloat(form.price) || 0,
      duration_minutes: form.duration ? parseInt(form.duration) : null,
      suggested_script: form.script || null,
    });
    if (!error) {
      toast.success("Micro-package created!");
      setShowCreate(false);
      setForm({ title: "", description: "", moods: [], price: "", duration: "", script: "" });
      fetchPackages();
    } else {
      toast.error("Failed to create package");
    }
  };

  const handleGenerateScript = async () => {
    if (!form.title) { toast.error("Enter a title first"); return; }
    setIsGeneratingScript(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-micro-package", {
        body: {
          action: "generate-script",
          packageTitle: form.title,
          packageDescription: form.description,
          moodTriggers: form.moods,
          businessName: profile.business_name,
        },
      });
      if (error) throw error;
      if (data?.scripts?.length) {
        setForm(f => ({ ...f, script: data.scripts.map((s: any) => `[${s.mood_context}] ${s.script}`).join("\n\n") }));
        toast.success("Voice scripts generated!");
      }
    } catch (err: any) {
      toast.error(err.message || "Script generation failed");
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const toggleActive = async (pkg: MicroPackage) => {
    await supabase.from("micro_packages").update({ is_active: !pkg.is_active }).eq("id", pkg.id);
    setPackages(prev => prev.map(p => p.id === pkg.id ? { ...p, is_active: !p.is_active } : p));
  };

  const handleDelete = async (id: string) => {
    await supabase.from("micro_packages").delete().eq("id", id);
    setPackages(prev => prev.filter(p => p.id !== id));
    toast.success("Package deleted");
  };

  const totalImpressions = packages.reduce((s, p) => s + p.total_impressions, 0);
  const totalConversions = packages.reduce((s, p) => s + p.total_conversions, 0);
  const conversionRate = totalImpressions > 0 ? ((totalConversions / totalImpressions) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Zap className="h-7 w-7 text-primary" /> Companion Upsell Micro-Packages
          </h1>
          <p className="text-muted-foreground">Mood-triggered offers delivered via the AI companion's voice</p>
        </div>
        <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-2" /> Create Package</Button>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Active Packages", value: packages.filter(p => p.is_active).length, icon: Zap },
          { label: "Total Impressions", value: totalImpressions, icon: Eye },
          { label: "Conversions", value: totalConversions, icon: MousePointer },
          { label: "Conversion Rate", value: `${conversionRate}%`, icon: TrendingUp },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card><CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className="h-8 w-8 text-primary opacity-60" />
              </div>
            </CardContent></Card>
          </motion.div>
        ))}
      </div>

      {/* Packages List */}
      {isLoading ? (
        <div className="grid gap-4">{[1, 2].map(i => <Card key={i}><CardContent className="h-24 animate-pulse bg-muted rounded" /></Card>)}</div>
      ) : packages.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No micro-packages yet. Create your first one!</CardContent></Card>
      ) : (
        <div className="grid gap-4">
          {packages.map((pkg, i) => (
            <motion.div key={pkg.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className={!pkg.is_active ? "opacity-60" : ""}>
                <CardContent className="pt-4">
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{pkg.title}</h3>
                        <Badge variant={pkg.is_active ? "default" : "secondary"}>{pkg.is_active ? "Active" : "Paused"}</Badge>
                      </div>
                      {pkg.description && <p className="text-sm text-muted-foreground mt-1">{pkg.description}</p>}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {pkg.mood_trigger?.map(m => <Badge key={m} variant="outline" className="text-xs">{m}</Badge>)}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Price</p>
                        <p className="font-bold">${pkg.price}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Views</p>
                        <p className="font-medium">{pkg.total_impressions}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Converts</p>
                        <p className="font-medium">{pkg.total_conversions}</p>
                      </div>
                      <Switch checked={pkg.is_active} onCheckedChange={() => toggleActive(pkg)} />
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(pkg.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </div>
                  {pkg.suggested_script && (
                    <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                      <p className="text-xs font-medium text-primary mb-1 flex items-center gap-1"><Volume2 className="h-3 w-3" /> Companion Voice Script</p>
                      <p className="text-sm whitespace-pre-line">{pkg.suggested_script}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Micro-Package</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Package title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <Textarea placeholder="Description (optional)" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            <div>
              <p className="text-sm font-medium mb-2">Mood Triggers</p>
              <div className="flex flex-wrap gap-2">
                {moodOptions.map(m => (
                  <Badge key={m} variant={form.moods.includes(m) ? "default" : "outline"} className="cursor-pointer"
                    onClick={() => setForm(f => ({ ...f, moods: f.moods.includes(m) ? f.moods.filter(x => x !== m) : [...f.moods, m] }))}>
                    {m}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="Price ($)" type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
              <Input placeholder="Duration (min)" type="number" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium">Voice Script</p>
                <Button variant="outline" size="sm" onClick={handleGenerateScript} disabled={isGeneratingScript}>
                  <Sparkles className="h-3 w-3 mr-1" /> {isGeneratingScript ? "Generating..." : "AI Generate"}
                </Button>
              </div>
              <Textarea placeholder="Companion voice script..." rows={4} value={form.script} onChange={e => setForm(f => ({ ...f, script: e.target.value }))} />
            </div>
            <Button onClick={handleCreate} className="w-full">Create Package</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
