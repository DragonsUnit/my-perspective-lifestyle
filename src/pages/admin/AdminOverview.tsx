import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Users, Building2, CreditCard, ShoppingBag, TrendingUp, AlertTriangle, Shield, Star } from "lucide-react";

interface Stats {
  totalUsers: number;
  totalBusinesses: number;
  totalBookings: number;
  totalRevenue: number;
  pendingVerifications: number;
  activeSignals: number;
}

export default function AdminOverview() {
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, totalBusinesses: 0, totalBookings: 0, totalRevenue: 0, pendingVerifications: 0, activeSignals: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [profiles, businesses, bookings, pendingBiz, signals] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("business_profiles").select("*", { count: "exact", head: true }),
        supabase.from("business_bookings").select("total_amount"),
        supabase.from("business_profiles").select("*", { count: "exact", head: true }).eq("verification_status", "pending"),
        supabase.from("safety_signals").select("*", { count: "exact", head: true }).eq("is_active", true),
      ]);

      const revenue = (bookings.data || []).reduce((sum: number, b: any) => sum + Number(b.total_amount || 0), 0);

      setStats({
        totalUsers: profiles.count || 0,
        totalBusinesses: businesses.count || 0,
        totalBookings: (bookings.data || []).length,
        totalRevenue: revenue,
        pendingVerifications: pendingBiz.count || 0,
        activeSignals: signals.count || 0,
      });
      setLoading(false);
    };
    fetchStats();
  }, []);

  const cards = [
    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "bg-blue-500/10 text-blue-500" },
    { label: "Businesses", value: stats.totalBusinesses, icon: Building2, color: "bg-primary/10 text-primary" },
    { label: "Bookings", value: stats.totalBookings, icon: ShoppingBag, color: "bg-secondary/10 text-secondary-foreground" },
    { label: "Revenue", value: `$${stats.totalRevenue.toLocaleString()}`, icon: CreditCard, color: "bg-accent/10 text-accent-foreground" },
    { label: "Pending Verifications", value: stats.pendingVerifications, icon: Shield, color: "bg-yellow-500/10 text-yellow-600" },
    { label: "Active Safety Signals", value: stats.activeSignals, icon: AlertTriangle, color: "bg-destructive/10 text-destructive" },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-card border border-border rounded-2xl p-6 animate-pulse">
            <div className="h-10 w-10 bg-muted rounded-xl mb-4" />
            <div className="h-8 w-20 bg-muted rounded mb-2" />
            <div className="h-4 w-28 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">Platform Overview</h2>
        <p className="text-muted-foreground">Real-time metrics across the entire platform</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-card border border-border rounded-2xl p-6"
          >
            <div className={`w-10 h-10 rounded-xl ${card.color} flex items-center justify-center mb-4`}>
              <card.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-display font-bold">{card.value}</p>
            <p className="text-sm text-muted-foreground">{card.label}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
