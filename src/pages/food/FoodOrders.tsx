import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Clock, CheckCircle2, XCircle, Package, ChefHat, Bike, ShoppingBag,
  ChevronRight, UtensilsCrossed, RotateCcw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any; step: number }> = {
  pending: { label: "Pending", color: "bg-yellow-500", icon: Clock, step: 1 },
  confirmed: { label: "Confirmed", color: "bg-blue-500", icon: CheckCircle2, step: 2 },
  preparing: { label: "Preparing", color: "bg-orange-500", icon: ChefHat, step: 3 },
  ready: { label: "Ready", color: "bg-green-500", icon: Package, step: 4 },
  picked_up: { label: "Picked Up", color: "bg-primary", icon: ShoppingBag, step: 5 },
  delivered: { label: "Delivered", color: "bg-primary", icon: Bike, step: 5 },
  completed: { label: "Completed", color: "bg-primary", icon: CheckCircle2, step: 5 },
  cancelled: { label: "Cancelled", color: "bg-destructive", icon: XCircle, step: 0 },
};

interface Order {
  id: string;
  order_number: string;
  status: string;
  order_type: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  created_at: string;
  estimated_ready_at: string | null;
  restaurant_id: string;
  food_restaurants?: { name: string; cover_image: string | null };
}

export default function FoodOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active");

  useEffect(() => {
    fetchOrders();
    const channel = supabase
      .channel("food_orders_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "food_orders" }, () => fetchOrders())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchOrders = async () => {
    const { data } = await supabase
      .from("food_orders")
      .select("*, food_restaurants(name, cover_image)")
      .order("created_at", { ascending: false });
    if (data) setOrders(data as any);
    setLoading(false);
  };

  const active = orders.filter(o => !["completed", "cancelled", "delivered"].includes(o.status));
  const past = orders.filter(o => ["completed", "cancelled", "delivered"].includes(o.status));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="max-w-4xl mx-auto px-4 pt-24 pb-16">
        <h1 className="text-3xl font-display font-bold mb-6 flex items-center gap-3">
          <UtensilsCrossed className="w-7 h-7 text-primary" /> My Food Orders
        </h1>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="active">Active ({active.length})</TabsTrigger>
            <TabsTrigger value="past">Past Orders ({past.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {loading ? (
              <div className="space-y-4">{[1,2].map(i => <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />)}</div>
            ) : active.length === 0 ? (
              <Card className="p-8 text-center">
                <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">No active orders</h3>
                <p className="text-muted-foreground text-sm mb-4">Your current orders will appear here</p>
                <Button asChild><Link to="/food">Browse Restaurants</Link></Button>
              </Card>
            ) : active.map(order => <OrderCard key={order.id} order={order} isActive />)}
          </TabsContent>

          <TabsContent value="past" className="space-y-4">
            {past.length === 0 ? (
              <Card className="p-8 text-center">
                <RotateCcw className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No past orders yet</p>
              </Card>
            ) : past.map(order => <OrderCard key={order.id} order={order} />)}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function OrderCard({ order, isActive }: { order: Order; isActive?: boolean }) {
  const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const StatusIcon = config.icon;
  const progress = config.step * 20;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={`overflow-hidden ${isActive ? "border-primary/30 shadow-md" : ""}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{(order as any).food_restaurants?.name || "Restaurant"}</h3>
                <Badge className={`${config.color} text-white text-xs`}>
                  <StatusIcon className="w-3 h-3 mr-1" /> {config.label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                #{order.order_number} · {order.order_type === "delivery" ? "Delivery" : "Pickup"} · {new Date(order.created_at).toLocaleDateString()}
              </p>
            </div>
            <span className="font-bold text-primary">${order.total.toFixed(2)}</span>
          </div>

          {isActive && order.status !== "cancelled" && (
            <div className="mb-3">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>Placed</span><span>Confirmed</span><span>Preparing</span><span>Ready</span><span>{order.order_type === "delivery" ? "Delivered" : "Picked Up"}</span>
              </div>
            </div>
          )}

          {order.estimated_ready_at && isActive && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" /> Est. ready: {new Date(order.estimated_ready_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}

          <div className="flex justify-between items-center mt-3 pt-3 border-t border-border/50">
            <Link to={`/food/restaurant/${order.restaurant_id}`}
              className="text-xs text-primary flex items-center hover:underline">
              View Restaurant <ChevronRight className="w-3 h-3" />
            </Link>
            {!isActive && (
              <Button size="sm" variant="outline" className="rounded-xl text-xs" asChild>
                <Link to={`/food/restaurant/${order.restaurant_id}`}>
                  <RotateCcw className="w-3 h-3 mr-1" /> Reorder
                </Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
