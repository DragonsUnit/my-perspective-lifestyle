import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreditCard, DollarSign, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function AdminCommissions() {
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ gross: 0, commission: 0, net: 0 });

  useEffect(() => {
    const fetchPayouts = async () => {
      const { data } = await supabase
        .from("business_payouts")
        .select("*, business_profiles(business_name)")
        .order("created_at", { ascending: false });

      const items = data || [];
      setPayouts(items);
      setTotals({
        gross: items.reduce((s: number, p: any) => s + Number(p.gross_revenue), 0),
        commission: items.reduce((s: number, p: any) => s + Number(p.commission_amount), 0),
        net: items.reduce((s: number, p: any) => s + Number(p.net_amount), 0),
      });
      setLoading(false);
    };
    fetchPayouts();
  }, []);

  const stats = [
    { label: "Gross Revenue", value: `$${totals.gross.toLocaleString()}`, icon: DollarSign, color: "bg-primary/10 text-primary" },
    { label: "Commission Earned", value: `$${totals.commission.toLocaleString()}`, icon: TrendingUp, color: "bg-secondary/10 text-secondary-foreground" },
    { label: "Net Payouts", value: `$${totals.net.toLocaleString()}`, icon: CreditCard, color: "bg-accent/10 text-accent-foreground" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">Commissions & Payouts</h2>
        <p className="text-muted-foreground">Track platform revenue and business payouts</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-card border border-border rounded-2xl p-5"
          >
            <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center mb-3`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-display font-bold">{stat.value}</p>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Business</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Gross</TableHead>
              <TableHead>Commission</TableHead>
              <TableHead>Net</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><div className="h-4 w-16 bg-muted animate-pulse rounded" /></TableCell>)}</TableRow>
              ))
            ) : payouts.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No payouts yet</TableCell></TableRow>
            ) : (
              payouts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.business_profiles?.business_name || "—"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{p.period_start} → {p.period_end}</TableCell>
                  <TableCell>${Number(p.gross_revenue).toLocaleString()}</TableCell>
                  <TableCell className="text-primary">${Number(p.commission_amount).toLocaleString()}</TableCell>
                  <TableCell className="font-medium">${Number(p.net_amount).toLocaleString()}</TableCell>
                  <TableCell><Badge variant={p.status === "paid" ? "default" : "outline"} className="capitalize">{p.status}</Badge></TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
