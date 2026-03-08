import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3, TrendingUp, DollarSign, Star, Clock, Zap, Target,
  Loader2, Sparkles, ArrowUpRight, ArrowDownRight, Minus,
  Bike, Award, Lightbulb, Calendar, ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

const CHART_COLORS = ["#10b981", "#8b5cf6", "#f59e0b", "#3b82f6", "#ef4444", "#06b6d4"];

export default function RiderAnalytics() {
  const { rider } = useOutletContext<any>();
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, [rider.id]);

  const fetchHistory = async () => {
    const { data } = await supabase.from("delivery_assignments")
      .select("*, food_orders(order_number, total), food_restaurants(name)")
      .eq("rider_id", rider.id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (data) setAssignments(data);
    setLoading(false);
  };

  // Compute stats
  const stats = useMemo(() => {
    const delivered = assignments.filter(a => a.status === "delivered");
    const cancelled = assignments.filter(a => a.status === "cancelled");
    const totalEarnings = delivered.reduce((s, a) => s + (a.rider_earnings || 0), 0);
    const avgRating = delivered.filter(a => a.customer_rating).reduce((s, a, _, arr) =>
      s + (a.customer_rating || 0) / arr.length, 0);
    const avgDeliveryTime = delivered.filter(a => a.actual_pickup_at && a.actual_delivery_at)
      .reduce((s, a, _, arr) => {
        const mins = (new Date(a.actual_delivery_at).getTime() - new Date(a.actual_pickup_at).getTime()) / 60000;
        return s + mins / arr.length;
      }, 0);
    return { delivered: delivered.length, cancelled: cancelled.length, totalEarnings, avgRating, avgDeliveryTime };
  }, [assignments]);

  // Weekly data for charts
  const weeklyData = useMemo(() => {
    const days: Record<string, { date: string; deliveries: number; earnings: number }> = {};
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days[key] = { date: d.toLocaleDateString("en", { weekday: "short" }), deliveries: 0, earnings: 0 };
    }
    assignments.filter(a => a.status === "delivered").forEach(a => {
      const key = new Date(a.actual_delivery_at || a.created_at).toISOString().slice(0, 10);
      if (days[key]) {
        days[key].deliveries++;
        days[key].earnings += a.rider_earnings || 0;
      }
    });
    return Object.values(days);
  }, [assignments]);

  // Hourly distribution
  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i.toString().padStart(2, "0")}:00`,
      deliveries: 0,
    }));
    assignments.filter(a => a.status === "delivered").forEach(a => {
      const h = new Date(a.actual_delivery_at || a.created_at).getHours();
      hours[h].deliveries++;
    });
    return hours.filter(h => h.deliveries > 0);
  }, [assignments]);

  // Status distribution
  const statusPie = useMemo(() => {
    const map: Record<string, number> = {};
    assignments.forEach(a => { map[a.status] = (map[a.status] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name: name.replace("_", " "), value }));
  }, [assignments]);

  // Rating distribution
  const ratingData = useMemo(() => {
    const dist = [0, 0, 0, 0, 0];
    assignments.filter(a => a.customer_rating).forEach(a => { dist[a.customer_rating - 1]++; });
    return dist.map((count, i) => ({ rating: `${i + 1}★`, count }));
  }, [assignments]);

  const fetchAiInsights = async () => {
    setAiLoading(true);
    try {
      const recentStats = {
        last7Days: weeklyData.reduce((s, d) => s + d.deliveries, 0),
        avgEarningsPerDay: weeklyData.reduce((s, d) => s + d.earnings, 0) / 7,
        completionRate: stats.delivered / (stats.delivered + stats.cancelled || 1) * 100,
        avgDeliveryTime: stats.avgDeliveryTime,
      };
      const { data, error } = await supabase.functions.invoke("ai-rider-coach", {
        body: {
          riderName: rider.full_name,
          totalDeliveries: rider.total_deliveries,
          rating: rider.rating,
          recentStats,
          weeklyData,
        },
      });
      if (error) throw error;
      if (data?.error) {
        toast({ title: "AI Error", description: data.error, variant: "destructive" });
      } else {
        setAiInsights(data.insights);
      }
    } catch (e: any) {
      toast({ title: "Failed to get insights", description: e.message, variant: "destructive" });
    }
    setAiLoading(false);
  };

  if (loading) return (
    <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-emerald-500" /></div>
  );

  const TrendIcon = ({ trend }: { trend: string }) =>
    trend === "up" ? <ArrowUpRight className="w-4 h-4 text-emerald-500" /> :
    trend === "down" ? <ArrowDownRight className="w-4 h-4 text-red-500" /> :
    <Minus className="w-4 h-4 text-muted-foreground" />;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-500" /> Analytics
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Performance insights & AI coaching</p>
        </div>
        <Button
          onClick={fetchAiInsights}
          disabled={aiLoading}
          className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-500/20"
        >
          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
          AI Coach
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Completed", value: stats.delivered, icon: Bike, color: "text-emerald-500", bg: "bg-emerald-500/10" },
          { label: "Earnings", value: `$${stats.totalEarnings.toFixed(0)}`, icon: DollarSign, color: "text-purple-500", bg: "bg-purple-500/10" },
          { label: "Avg Rating", value: stats.avgRating > 0 ? stats.avgRating.toFixed(1) : rider.rating?.toFixed(1) || "5.0", icon: Star, color: "text-yellow-500", bg: "bg-yellow-500/10" },
          { label: "Avg Time", value: stats.avgDeliveryTime > 0 ? `${stats.avgDeliveryTime.toFixed(0)}m` : "N/A", icon: Clock, color: "text-blue-500", bg: "bg-blue-500/10" },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className={`${kpi.bg} border-none`}>
              <CardContent className="p-4 text-center">
                <kpi.icon className={`w-5 h-5 mx-auto mb-1.5 ${kpi.color}`} />
                <p className="text-2xl font-bold">{kpi.value}</p>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* AI Insights Panel */}
      <AnimatePresence>
        {aiInsights && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <Card className="border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-purple-500/5 overflow-hidden">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-500" /> AI Performance Coach
                  <Badge className="bg-emerald-500 text-white ml-auto">
                    {aiInsights.performanceScore}/100
                  </Badge>
                </CardTitle>
                <p className="text-sm text-muted-foreground">{aiInsights.performanceLabel}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Performance Score Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Performance Score</span>
                    <span className="font-bold text-emerald-500">{aiInsights.performanceScore}%</span>
                  </div>
                  <Progress value={aiInsights.performanceScore} className="h-3" />
                </div>

                {/* Highlights */}
                {aiInsights.highlights?.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {aiInsights.highlights.map((h: any, i: number) => (
                      <div key={i} className="bg-card/60 rounded-xl p-3 border">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">{h.title}</span>
                          <TrendIcon trend={h.trend} />
                        </div>
                        <p className="text-sm font-bold">{h.value}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tips */}
                {aiInsights.tips?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                      <Lightbulb className="w-3 h-3" /> IMPROVEMENT TIPS
                    </p>
                    <div className="space-y-2">
                      {aiInsights.tips.map((tip: any, i: number) => (
                        <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                          className="flex items-start gap-3 bg-card/60 rounded-xl p-3 border">
                          <Badge variant="outline" className={`text-[10px] shrink-0 ${
                            tip.impact === "high" ? "border-emerald-500 text-emerald-500" :
                            tip.impact === "medium" ? "border-yellow-500 text-yellow-500" :
                            "border-muted-foreground text-muted-foreground"
                          }`}>{tip.impact}</Badge>
                          <div>
                            <p className="text-xs font-medium capitalize text-muted-foreground">{tip.category}</p>
                            <p className="text-sm">{tip.tip}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Earnings Forecast & Peak Hours */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-card/60 rounded-xl p-3 border">
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                      <DollarSign className="w-3 h-3" /> Earnings Forecast
                    </p>
                    <p className="text-sm">{aiInsights.earningsForecast}</p>
                  </div>
                  <div className="bg-card/60 rounded-xl p-3 border">
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                      <Calendar className="w-3 h-3" /> Peak Hours
                    </p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {aiInsights.peakHours?.map((h: string, i: number) => (
                        <Badge key={i} variant="secondary" className="text-[10px]">{h}</Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Motivational Message */}
                <div className="bg-gradient-to-r from-emerald-500/10 to-purple-500/10 rounded-xl p-4 text-center border border-emerald-500/20">
                  <Award className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-medium italic">{aiInsights.motivationalMessage}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Weekly Earnings & Deliveries Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" /> Weekly Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={weeklyData}>
              <defs>
                <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorDeliveries" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "12px",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="earnings" name="Earnings ($)" stroke="#10b981" fill="url(#colorEarnings)" strokeWidth={2} />
              <Area type="monotone" dataKey="deliveries" name="Deliveries" stroke="#8b5cf6" fill="url(#colorDeliveries)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Hourly Distribution & Status Pie */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Peak Hours Bar Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-500" /> Delivery Hours
            </CardTitle>
          </CardHeader>
          <CardContent>
            {hourlyData.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No delivery data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={hourlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="hour" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "12px",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="deliveries" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Status Pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="w-4 h-4 text-purple-500" /> Status Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statusPie.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={statusPie} cx="50%" cy="50%" innerRadius={40} outerRadius={70}
                    paddingAngle={3} dataKey="value" label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    } labelLine={false}>
                    {statusPie.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rating Distribution */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-500" /> Rating Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          {ratingData.every(r => r.count === 0) ? (
            <p className="text-xs text-muted-foreground text-center py-8">No ratings yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={ratingData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis type="category" dataKey="rating" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} width={35} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
