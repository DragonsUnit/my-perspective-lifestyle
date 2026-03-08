import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bike, MapPin, Package, Users, CheckCircle2, Clock, AlertTriangle,
  RefreshCw, Loader2, Navigation, Phone, ChevronRight, Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function DeliveryManagement() {
  const context = useOutletContext<any>();
  const { toast } = useToast();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [riders, setRiders] = useState<any[]>([]);
  const [readyOrders, setReadyOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignDialog, setAssignDialog] = useState<string | null>(null);
  const [selectedRider, setSelectedRider] = useState("");

  useEffect(() => {
    if (context?.profile?.id) init();
  }, [context?.profile?.id]);

  const init = async () => {
    const { data: rest } = await supabase.from("food_restaurants").select("*")
      .eq("business_id", context.profile.id).single();
    if (!rest) { setLoading(false); return; }
    setRestaurant(rest);

    await Promise.all([
      fetchAssignments(rest.id),
      fetchRiders(),
      fetchReadyOrders(rest.id),
    ]);

    // Realtime
    supabase.channel("delivery-mgmt")
      .on("postgres_changes", { event: "*", schema: "public", table: "delivery_assignments",
        filter: `restaurant_id=eq.${rest.id}` }, () => fetchAssignments(rest.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "food_orders",
        filter: `restaurant_id=eq.${rest.id}` }, () => fetchReadyOrders(rest.id))
      .subscribe();

    setLoading(false);
  };

  const fetchAssignments = async (restaurantId: string) => {
    const { data } = await supabase.from("delivery_assignments")
      .select("*, food_orders(order_number, total, delivery_address, status), delivery_riders(full_name, phone, vehicle_type, is_available, current_latitude, current_longitude)")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false });
    if (data) setAssignments(data);
  };

  const fetchRiders = async () => {
    const { data } = await supabase.from("delivery_riders")
      .select("*").eq("is_active", true);
    if (data) setRiders(data);
  };

  const fetchReadyOrders = async (restaurantId: string) => {
    const { data } = await supabase.from("food_orders")
      .select("*").eq("restaurant_id", restaurantId)
      .eq("order_type", "delivery")
      .in("status", ["ready", "confirmed", "preparing"])
      .order("created_at", { ascending: false });
    if (data) setReadyOrders(data);
  };

  const assignRider = async (orderId: string) => {
    if (!selectedRider || !restaurant) return;

    const order = readyOrders.find(o => o.id === orderId);
    const { error } = await supabase.from("delivery_assignments").insert({
      order_id: orderId,
      rider_id: selectedRider,
      restaurant_id: restaurant.id,
      assigned_by: context.profile.user_id,
      status: "assigned",
      pickup_latitude: restaurant.latitude,
      pickup_longitude: restaurant.longitude,
      dropoff_latitude: order?.delivery_latitude,
      dropoff_longitude: order?.delivery_longitude,
      dropoff_address: order?.delivery_address,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Rider assigned!" });
      setAssignDialog(null);
      setSelectedRider("");
      fetchAssignments(restaurant.id);
      fetchReadyOrders(restaurant.id);
    }
  };

  const active = assignments.filter(a => !["delivered", "cancelled"].includes(a.status));
  const completed = assignments.filter(a => ["delivered", "cancelled"].includes(a.status));
  const unassigned = readyOrders.filter(o =>
    !assignments.some(a => a.order_id === o.id && !["cancelled"].includes(a.status))
  );
  const availableRiders = riders.filter(r => r.is_available);

  const statusColors: Record<string, string> = {
    assigned: "bg-blue-500", verifying: "bg-yellow-500", picked_up: "bg-orange-500",
    en_route: "bg-purple-500", arrived: "bg-green-500", delivered: "bg-emerald-500",
    cancelled: "bg-destructive",
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (!restaurant) return (
    <div className="text-center py-16">
      <Bike className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
      <p className="text-muted-foreground">Set up your restaurant first</p>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <Bike className="w-6 h-6 text-primary" /> Delivery Management
          </h2>
          <p className="text-muted-foreground text-sm">
            {active.length} active · {availableRiders.length} riders online · {unassigned.length} awaiting assignment
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => restaurant && init()}>
          <RefreshCw className="w-4 h-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Unassigned", count: unassigned.length, color: "text-yellow-600 bg-yellow-500/10" },
          { label: "Active", count: active.length, color: "text-blue-600 bg-blue-500/10" },
          { label: "Riders Online", count: availableRiders.length, color: "text-emerald-600 bg-emerald-500/10" },
          { label: "Completed", count: completed.filter(c => c.status === "delivered").length, color: "text-green-600 bg-green-500/10" },
        ].map(s => (
          <Card key={s.label} className={s.color}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{s.count}</p>
              <p className="text-xs">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Unassigned Orders */}
      {unassigned.length > 0 && (
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500 animate-pulse" />
              Awaiting Rider Assignment ({unassigned.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {unassigned.map(order => (
              <Card key={order.id}>
                <CardContent className="p-3 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-sm">#{order.order_number}</span>
                    <p className="text-xs text-muted-foreground">{order.delivery_address || "No address"}</p>
                    <p className="text-xs text-muted-foreground">${order.total?.toFixed(2)}</p>
                  </div>
                  <Dialog open={assignDialog === order.id} onOpenChange={o => setAssignDialog(o ? order.id : null)}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="rounded-xl bg-primary text-primary-foreground">
                        <Users className="w-3 h-3 mr-1" /> Assign Rider
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Assign Rider to #{order.order_number}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 mt-4">
                        <Select value={selectedRider} onValueChange={setSelectedRider}>
                          <SelectTrigger><SelectValue placeholder="Select a rider..." /></SelectTrigger>
                          <SelectContent>
                            {availableRiders.length === 0 ? (
                              <SelectItem value="_none" disabled>No riders available</SelectItem>
                            ) : (
                              availableRiders.map(r => (
                                <SelectItem key={r.id} value={r.id}>
                                  {r.full_name} · {r.vehicle_type} · ★{r.rating?.toFixed(1)}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                        <Button className="w-full" onClick={() => assignRider(order.id)}
                          disabled={!selectedRider}>
                          Confirm Assignment
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Active / History Tabs */}
      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active ({active.length})</TabsTrigger>
          <TabsTrigger value="history">History ({completed.length})</TabsTrigger>
          <TabsTrigger value="riders">Riders ({riders.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-3 mt-4">
          {active.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground text-sm">No active deliveries</p>
            </Card>
          ) : active.map(a => (
            <Card key={a.id} className="hover:border-primary/30 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-sm">#{a.food_orders?.order_number}</span>
                      <Badge className={`${statusColors[a.status]} text-white text-xs`}>
                        {a.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm flex items-center gap-1">
                      <Bike className="w-3 h-3" /> {a.delivery_riders?.full_name}
                      <span className="text-xs text-muted-foreground">({a.delivery_riders?.vehicle_type})</span>
                    </p>
                    {a.dropoff_address && (
                      <p className="text-xs text-muted-foreground mt-1">📍 {a.dropoff_address}</p>
                    )}
                    {a.delivery_riders?.current_latitude && (
                      <motion.p animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 2 }}
                        className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                        <Navigation className="w-3 h-3" /> Live tracking
                      </motion.p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary text-sm">${a.food_orders?.total?.toFixed(2)}</p>
                    {a.delivery_riders?.phone && (
                      <a href={`tel:${a.delivery_riders.phone}`}>
                        <Button variant="ghost" size="sm" className="text-xs mt-1">
                          <Phone className="w-3 h-3 mr-1" /> Call
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="history" className="space-y-2 mt-4">
          {completed.slice(0, 20).map(a => (
            <Card key={a.id} className="opacity-70">
              <CardContent className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {a.status === "delivered" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  )}
                  <span className="font-mono text-sm">#{a.food_orders?.order_number}</span>
                  <span className="text-xs text-muted-foreground">{a.delivery_riders?.full_name}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(a.created_at).toLocaleDateString()}
                </span>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="riders" className="space-y-2 mt-4">
          {riders.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground text-sm">No registered riders</p>
            </Card>
          ) : riders.map(r => (
            <Card key={r.id}>
              <CardContent className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    r.is_available ? "bg-emerald-500/20" : "bg-muted"}`}>
                    <Bike className={`w-5 h-5 ${r.is_available ? "text-emerald-500" : "text-muted-foreground"}`} />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{r.full_name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="capitalize">{r.vehicle_type}</span> ·
                      <span>★ {r.rating?.toFixed(1)}</span> ·
                      <span>{r.total_deliveries} deliveries</span>
                    </div>
                  </div>
                </div>
                <Badge variant={r.is_available ? "default" : "secondary"}
                  className={r.is_available ? "bg-emerald-500 text-white" : ""}>
                  {r.is_available ? "Online" : "Offline"}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
