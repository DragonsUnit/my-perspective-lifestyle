import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, Users, Building2, DollarSign } from "lucide-react";

export default function AdminAnalytics() {
  const [bookingsByType, setBookingsByType] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      const { data: services } = await supabase
        .from("business_services")
        .select("category, total_bookings, base_price");

      if (services) {
        const byCategory: Record<string, { bookings: number; revenue: number }> = {};
        services.forEach(s => {
          if (!byCategory[s.category]) byCategory[s.category] = { bookings: 0, revenue: 0 };
          byCategory[s.category].bookings += s.total_bookings;
          byCategory[s.category].revenue += s.base_price * s.total_bookings;
        });

        setBookingsByType(Object.entries(byCategory).map(([name, data]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          bookings: data.bookings,
          revenue: data.revenue,
        })));
      }
      setLoading(false);
    };
    fetchAnalytics();
  }, []);

  const COLORS = [
    "hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--accent))",
    "hsl(var(--destructive))", "hsl(152, 65%, 50%)", "hsl(48, 96%, 53%)"
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">Platform Analytics</h2>
        <p className="text-muted-foreground">Insights across all platform activity</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bookings by Category */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl p-6"
        >
          <h3 className="font-display font-semibold text-lg mb-4">Bookings by Category</h3>
          {bookingsByType.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={bookingsByType}>
                <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px' }}
                />
                <Bar dataKey="bookings" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">No data yet</div>
          )}
        </motion.div>

        {/* Revenue Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-border rounded-2xl p-6"
        >
          <h3 className="font-display font-semibold text-lg mb-4">Revenue Distribution</h3>
          {bookingsByType.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={bookingsByType}
                  dataKey="revenue"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {bookingsByType.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">No data yet</div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
