import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, MapPin, Eye, EyeOff } from "lucide-react";
import { format } from "date-fns";
import { toast } from "@/hooks/use-toast";

export default function AdminSafety() {
  const [signals, setSignals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchSignals(); }, []);

  const fetchSignals = async () => {
    const { data } = await supabase
      .from("safety_signals")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setSignals(data || []);
    setLoading(false);
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase.from("safety_signals").update({ is_active: !isActive }).eq("id", id);
    if (error) { toast({ title: "Error", variant: "destructive" }); return; }
    toast({ title: isActive ? "Signal deactivated" : "Signal reactivated" });
    fetchSignals();
  };

  const severityColor = (s: number) => s >= 4 ? "destructive" : s >= 2 ? "secondary" : "outline";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">Safety Monitoring</h2>
        <p className="text-muted-foreground">Crowdsourced safety signals across the platform</p>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Signal</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Votes</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><div className="h-4 w-16 bg-muted animate-pulse rounded" /></TableCell>)}</TableRow>
              ))
            ) : signals.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No safety signals</TableCell></TableRow>
            ) : (
              signals.map((signal) => (
                <TableRow key={signal.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-destructive" />
                      <div>
                        <p className="font-medium text-sm">{signal.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{signal.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">{signal.category}</TableCell>
                  <TableCell><Badge variant={severityColor(signal.severity) as any}>{signal.severity}/5</Badge></TableCell>
                  <TableCell><span className="text-xs text-muted-foreground">{Number(signal.latitude).toFixed(2)}, {Number(signal.longitude).toFixed(2)}</span></TableCell>
                  <TableCell><span className="text-sm">↑{signal.upvotes} ↓{signal.downvotes}</span></TableCell>
                  <TableCell><Badge variant={signal.is_active ? "default" : "outline"}>{signal.is_active ? "Active" : "Inactive"}</Badge></TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" onClick={() => toggleActive(signal.id, signal.is_active)} className="h-8 w-8 p-0">
                      {signal.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
