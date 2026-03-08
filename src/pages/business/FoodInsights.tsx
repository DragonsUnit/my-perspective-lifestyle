import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BarChart3, TrendingUp, Clock, Star, UtensilsCrossed, Loader2, Users, DollarSign
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

export default function FoodInsights() {
  const context = useOutletContext<any>();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (context?.profile?.id) fetchData();
  }, [context?.profile?.id]);

  const fetchData = async () => {
    const { data: rest } = await supabase.from("food_restaurants").select("*").eq("business_id", context.profile.id).single();
    if (rest) {
      setRestaurant(rest);
      const [ordersRes, menuRes, reviewsRes] = await Promise.all([
        supabase.from("food_orders").select("*").eq("restaurant_id", rest.id),
        supabase.from("food_menu_items").select("*").eq("restaurant_id", rest.id),
        supabase.from("food_reviews").select("*").eq("restaurant_id", rest.id),
      ]);
      if (ordersRes.data) setOrders(ordersRes.data);
      if (menuRes.data) setMenuItems(menuRes.data);
      if (reviewsRes.data) setReviews(reviewsRes.data);
    }
    setLoading(false);
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (!restaurant) return (
    <div className="text-center py-16">
      <BarChart3 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
      <p className="text-muted-foreground">Set up your food menu first to see insights</p>
    </div>
  );

  const completedOrders = orders.filter(o => o.status === "completed" || o.status === "delivered");
  const totalRevenue = completedOrders.reduce((s, o) => s + (o.total || 0), 0);
  const avgOrderValue = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;
  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  // Peak hours analysis
  const hourCounts: Record<number, number> = {};
  orders.forEach(o => {
    const h = new Date(o.created_at).getHours();
    hourCounts[h] = (hourCounts[h] || 0) + 1;
  });
  const peakHour = Object.entries(hourCounts).sort(([,a], [,b]) => b - a)[0];

  // Popular items
  const topItems = [...menuItems].sort((a, b) => (b.total_orders || 0) - (a.total_orders || 0)).slice(0, 5);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" /> Food Insights
        </h2>
        <p className="text-muted-foreground text-sm">{restaurant.name} · Performance overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: DollarSign, label: "Revenue", value: `$${totalRevenue.toFixed(0)}`, color: "text-green-600" },
          { icon: UtensilsCrossed, label: "Orders", value: completedOrders.length.toString(), color: "text-blue-600" },
          { icon: TrendingUp, label: "Avg Order", value: `$${avgOrderValue.toFixed(2)}`, color: "text-purple-600" },
          { icon: Star, label: "Avg Rating", value: avgRating ? avgRating.toFixed(1) : "N/A", color: "text-amber-600" },
        ].map(kpi => (
          <Card key={kpi.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
                <span className="text-xs text-muted-foreground">{kpi.label}</span>
              </div>
              <p className="text-2xl font-bold">{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Popular Items */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" /> Popular Dishes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topItems.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No order data yet</p>
            ) : topItems.map((item, i) => (
              <div key={item.id} className="flex items-center gap-3">
                <span className="text-lg font-bold text-muted-foreground w-6">#{i + 1}</span>
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted">
                  {item.image_url ? <img src={item.image_url} alt="" className="w-full h-full object-cover" /> :
                    <div className="flex items-center justify-center h-full"><UtensilsCrossed className="w-4 h-4 text-muted-foreground" /></div>}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.total_orders || 0} orders</p>
                </div>
                <span className="font-semibold text-sm">${item.price.toFixed(2)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Peak Hours & Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" /> Order Patterns
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {peakHour && (
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
                <p className="text-xs text-muted-foreground">Peak Ordering Time</p>
                <p className="text-lg font-bold">{parseInt(peakHour[0]) > 12 ? `${parseInt(peakHour[0]) - 12}PM` : `${peakHour[0]}AM`}</p>
                <p className="text-xs text-muted-foreground">{peakHour[1]} orders at this hour</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground">Menu Items</p>
                <p className="text-lg font-bold">{menuItems.length}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground">Reviews</p>
                <p className="text-lg font-bold">{reviews.length}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground">Delivery %</p>
                <p className="text-lg font-bold">
                  {orders.length > 0 ? Math.round((orders.filter(o => o.order_type === "delivery").length / orders.length) * 100) : 0}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground">Cancel Rate</p>
                <p className="text-lg font-bold">
                  {orders.length > 0 ? Math.round((orders.filter(o => o.status === "cancelled").length / orders.length) * 100) : 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Reviews */}
      {reviews.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Star className="w-5 h-5 text-primary" /> Recent Reviews
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {reviews.slice(0, 5).map(rev => (
              <div key={rev.id} className="flex gap-3 p-3 rounded-xl bg-muted/30">
                <div className="flex">{Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? "text-primary fill-primary" : "text-muted"}`} />
                ))}</div>
                <p className="text-sm flex-1">{rev.content || rev.title || "No comment"}</p>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(rev.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
