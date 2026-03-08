import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChefHat, Clock, CheckCircle2, XCircle, Package, Loader2, RefreshCw,
  Bike, ShoppingBag, AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const STATUS_FLOW: Record<string, { next: string; label: string; icon: any; color: string }> = {
  pending: { next: "confirmed", label: "Accept", icon: CheckCircle2, color: "bg-blue-500 hover:bg-blue-600" },
  confirmed: { next: "preparing", label: "Start Preparing", icon: ChefHat, color: "bg-orange-500 hover:bg-orange-600" },
  preparing: { next: "ready", label: "Mark Ready", icon: Package, color: "bg-green-500 hover:bg-green-600" },
  ready: { next: "completed", label: "Complete", icon: CheckCircle2, color: "bg-primary hover:bg-primary/90" },
};

interface Order {
  id: string;
  order_number: string;
  status: string;
  order_type: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  special_instructions: string | null;
  delivery_address: string | null;
  created_at: string;
  estimated_ready_at: string | null;
}

export default function FoodOrderQueue() {
  const context = useOutletContext<any>();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState<any>(null);

  useEffect(() => {
    if (context?.profile?.id) init();
  }, [context?.profile?.id]);

  const init = async () => {
    const { data: rest } = await supabase.from("food_restaurants").select("*").eq("business_id", context.profile.id).single();
    if (rest) {
      setRestaurant(rest);
      fetchOrders(rest.id);

      // Realtime
      supabase.channel("food_order_queue")
        .on("postgres_changes", { event: "*", schema: "public", table: "food_orders", filter: `restaurant_id=eq.${rest.id}` },
          () => fetchOrders(rest.id))
        .subscribe();
    }
    setLoading(false);
  };

  const fetchOrders = async (restaurantId: string) => {
    const { data } = await supabase.from("food_orders").select("*").eq("restaurant_id", restaurantId).order("created_at", { ascending: false });
    if (data) setOrders(data as Order[]);
  };

  const updateStatus = async (orderId: string, newStatus: string) => {
    const updates: any = { status: newStatus };
    if (newStatus === "confirmed") updates.confirmed_at = new Date().toISOString();
    if (newStatus === "preparing") updates.preparing_at = new Date().toISOString();
    if (newStatus === "ready") updates.ready_at = new Date().toISOString();
    if (newStatus === "completed") updates.picked_up_at = new Date().toISOString();

    const { error } = await supabase.from("food_orders").update(updates).eq("id", orderId);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else toast({ title: `Order ${newStatus}` });
  };

  const cancelOrder = async (orderId: string) => {
    await supabase.from("food_orders").update({ status: "cancelled", cancelled_at: new Date().toISOString() }).eq("id", orderId);
    toast({ title: "Order cancelled" });
  };

  const newOrders = orders.filter(o => o.status === "pending");
  const active = orders.filter(o => ["confirmed", "preparing", "ready"].includes(o.status));
  const completed = orders.filter(o => ["completed", "delivered", "cancelled"].includes(o.status));

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (!restaurant) return (
    <div className="text-center py-16">
      <ChefHat className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
      <p className="text-muted-foreground">Set up your food menu first to receive orders</p>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <ChefHat className="w-6 h-6 text-primary" /> Order Queue
          </h2>
          <p className="text-muted-foreground text-sm">{newOrders.length} new · {active.length} in progress</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => restaurant && fetchOrders(restaurant.id)}>
          <RefreshCw className="w-4 h-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "New", count: newOrders.length, color: "text-yellow-600 bg-yellow-500/10" },
          { label: "Active", count: active.length, color: "text-blue-600 bg-blue-500/10" },
          { label: "Completed", count: completed.filter(o => o.status !== "cancelled").length, color: "text-green-600 bg-green-500/10" },
          { label: "Cancelled", count: completed.filter(o => o.status === "cancelled").length, color: "text-red-600 bg-red-500/10" },
        ].map(s => (
          <Card key={s.label} className={`${s.color}`}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{s.count}</p>
              <p className="text-xs">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* New Orders Alert */}
      {newOrders.length > 0 && (
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500 animate-pulse" />
              New Orders ({newOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {newOrders.map(order => (
              <OrderRow key={order.id} order={order} onUpdateStatus={updateStatus} onCancel={cancelOrder} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Active */}
      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active ({active.length})</TabsTrigger>
          <TabsTrigger value="completed">History ({completed.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-3 mt-4">
          {active.length === 0 ? (
            <Card className="p-6 text-center"><p className="text-muted-foreground text-sm">No active orders</p></Card>
          ) : active.map(order => (
            <OrderRow key={order.id} order={order} onUpdateStatus={updateStatus} onCancel={cancelOrder} />
          ))}
        </TabsContent>

        <TabsContent value="completed" className="space-y-3 mt-4">
          {completed.slice(0, 20).map(order => (
            <OrderRow key={order.id} order={order} onUpdateStatus={updateStatus} onCancel={cancelOrder} />
          ))}
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}

function OrderRow({ order, onUpdateStatus, onCancel }: {
  order: Order; onUpdateStatus: (id: string, status: string) => void; onCancel: (id: string) => void;
}) {
  const flow = STATUS_FLOW[order.status];
  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500", confirmed: "bg-blue-500", preparing: "bg-orange-500",
    ready: "bg-green-500", completed: "bg-primary", cancelled: "bg-destructive", delivered: "bg-primary",
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono font-bold text-sm">#{order.order_number}</span>
              <Badge className={`${statusColors[order.status] || "bg-muted"} text-white text-xs`}>
                {order.status}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {order.order_type === "delivery" ? <><Bike className="w-3 h-3 mr-1" /> Delivery</> : <><ShoppingBag className="w-3 h-3 mr-1" /> Pickup</>}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(order.created_at).toLocaleString()}
            </p>
            {order.special_instructions && (
              <p className="text-xs mt-1 text-amber-600 italic">📝 {order.special_instructions}</p>
            )}
            {order.delivery_address && (
              <p className="text-xs mt-1 text-muted-foreground">📍 {order.delivery_address}</p>
            )}
          </div>
          <div className="text-right">
            <p className="font-bold text-primary">${order.total.toFixed(2)}</p>
            <div className="flex gap-1.5 mt-2">
              {flow && (
                <Button size="sm" className={`${flow.color} text-white rounded-xl text-xs`}
                  onClick={() => onUpdateStatus(order.id, flow.next)}>
                  <flow.icon className="w-3 h-3 mr-1" /> {flow.label}
                </Button>
              )}
              {!["completed", "cancelled", "delivered"].includes(order.status) && (
                <Button size="sm" variant="outline" className="rounded-xl text-xs text-destructive" onClick={() => onCancel(order.id)}>
                  <XCircle className="w-3 h-3 mr-1" /> Cancel
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
