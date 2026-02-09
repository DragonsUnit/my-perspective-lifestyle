import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Shield, AlertTriangle, MapPin, Plus, Loader2, ThumbsUp, ThumbsDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

const SIGNAL_CATEGORIES = ["Scam", "Theft", "Unsafe Area", "Road Hazard", "Weather", "Protest", "Health Risk", "Wildlife", "Other"];

interface SafetySignal {
  id: string;
  signal_type: string;
  category: string;
  title: string;
  description: string | null;
  severity: number;
  upvotes: number;
  downvotes: number;
  created_at: string;
  latitude: number;
  longitude: number;
}

export default function SafetySignals() {
  const [signals, setSignals] = useState<SafetySignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Other");
  const [signalType, setSignalType] = useState("warning");
  const [severity, setSeverity] = useState(3);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchSignals();

    const channel = supabase
      .channel("safety_signals_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "safety_signals" }, () => {
        fetchSignals();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchSignals = async () => {
    const { data } = await supabase
      .from("safety_signals")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(50);
    setSignals((data as SafetySignal[]) || []);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!user || !title.trim()) {
      toast({ title: "Please fill in the title", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("safety_signals").insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        category,
        signal_type: signalType,
        severity,
        latitude: 0,
        longitude: 0,
      });
      if (error) throw error;
      toast({ title: "Signal reported!" });
      setShowForm(false);
      setTitle("");
      setDescription("");
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "danger": return "destructive";
      case "warning": return "secondary";
      case "safe": return "default";
      default: return "outline";
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" /> Crowdsourced Safety Signals
          </h2>
          <p className="text-muted-foreground text-sm mt-1">Real-time alerts from fellow travelers</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          <Plus className="w-4 h-4 mr-2" /> Report
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <Input placeholder="Alert title (e.g., Pickpocket activity near Central Market)" value={title} onChange={e => setTitle(e.target.value)} />
            <Textarea placeholder="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
            <div className="grid grid-cols-3 gap-3">
              <Select value={signalType} onValueChange={setSignalType}>
                <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">ℹ️ Info</SelectItem>
                  <SelectItem value="warning">⚠️ Warning</SelectItem>
                  <SelectItem value="danger">🚨 Danger</SelectItem>
                  <SelectItem value="safe">✅ Safe</SelectItem>
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  {SIGNAL_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={String(severity)} onValueChange={v => setSeverity(Number(v))}>
                <SelectTrigger><SelectValue placeholder="Severity" /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map(s => <SelectItem key={s} value={String(s)}>Severity {s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSubmit} disabled={submitting} className="w-full">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Submit Report
            </Button>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
      ) : signals.length === 0 ? (
        <Card><CardContent className="pt-6 text-center text-muted-foreground">No active safety signals. The area seems clear! ✅</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {signals.map((signal, i) => (
            <motion.div key={signal.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className={signal.signal_type === "danger" ? "border-destructive/30" : signal.signal_type === "warning" ? "border-amber-500/30" : ""}>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={getTypeColor(signal.signal_type) as any}>{signal.signal_type}</Badge>
                        <Badge variant="outline" className="text-xs">{signal.category}</Badge>
                        <span className="text-xs text-muted-foreground">Severity: {signal.severity}/5</span>
                      </div>
                      <h3 className="font-medium">{signal.title}</h3>
                      {signal.description && <p className="text-sm text-muted-foreground mt-1">{signal.description}</p>}
                      <p className="text-xs text-muted-foreground mt-2">{new Date(signal.created_at).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> {signal.upvotes}</span>
                      <span className="flex items-center gap-1"><ThumbsDown className="w-3.5 h-3.5" /> {signal.downvotes}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
