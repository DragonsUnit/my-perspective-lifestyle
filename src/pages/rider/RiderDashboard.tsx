import { useState, useEffect } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bike, Package, Clock, DollarSign, Star, MapPin, Power, Loader2,
  ChevronRight, CheckCircle2, TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function RiderDashboard() {
  const { rider, setRider } = useOutletContext<any>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssignments();

    const channel = supabase.channel("rider-assignments")
      .on("postgres_changes", {
        event: "*", schema: "public", table: "delivery_assignments",
        filter: `rider_id=eq.${rider.id}`,
      }, () => fetchAssignments())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [rider.id]);

  const fetchAssignments = async () => {
    const { data } = await supabase.from("delivery_assignments")
      .select("*, food_orders(*), food_restaurants(name, address, phone)")
      .eq("rider_id", rider.id)
      .order("created_at", { ascending: false })
      .limit(20);
    if (data) setAssignments(data);
    setLoading(false);
  };

  const toggleAvailability = async () => {
    const newVal = !rider.is_available;
    await supabase.from("delivery_riders").update({ is_available: newVal }).eq("id", rider.id);
    setRider({ ...rider, is_available: newVal });
    toast({ title: newVal ? "You're online!" : "You're offline" });
  };

  const active = assignments.filter(a => !["delivered", "cancelled"].includes(a.status));
  const todayDelivered = assignments.filter(a =>
    a.status === "delivered" && new Date(a.actual_delivery_at).toDateString() === new Date().toDateString()
  );

  const statusColors: Record<string, string> = {
    assigned: "bg-blue-500", picked_up: "bg-orange-500", en_route: "bg-purple-500",
    arrived: "bg-green-500", delivered: "bg-emerald-500", cancelled: "bg-destructive",
    verifying: "bg-yellow-500",
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Availability Toggle */}
      <Card className={`border-2 transition-colors ${rider.is_available ? "border-emerald-500/50 bg-emerald-500/5" : "border-muted"}`}>
        <CardContent className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div
              animate={rider.is_available ? { scale: [1, 1.1, 1] } : {}}
              transition={{ repeat: Infinity, duration: 2 }}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                rider.is_available ? "bg-emerald-500/20" : "bg-muted"}`}>
              <Power className={`w-6 h-6 ${rider.is_available ? "text-emerald-500" : "text-muted-foreground"}`} />
            </motion.div>
            <div>
              <p className="font-bold">{rider.is_available ? "Ready for Deliveries" : "Currently Offline"}</p>
              <p className="text-xs text-muted-foreground">
                {rider.is_available ? "You'll receive new delivery assignments" : "Toggle on to start receiving orders"}
              </p>
            </div>
          </div>
          <Switch checked={rider.is_available} onCheckedChange={toggleAvailability} />
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Active", value: active.length, icon: Package, color: "text-blue-500 bg-blue-500/10" },
          { label: "Today", value: todayDelivered.length, icon: CheckCircle2, color: "text-emerald-500 bg-emerald-500/10" },
          { label: "Total", value: rider.total_deliveries, icon: TrendingUp, color: "text-purple-500 bg-purple-500/10" },
          { label: "Rating", value: rider.rating?.toFixed(1) || "5.0", icon: Star, color: "text-yellow-500 bg-yellow-500/10" },
        ].map(s => (
          <Card key={s.label} className={s.color}>
            <CardContent className="p-4 text-center">
              <s.icon className="w-5 h-5 mx-auto mb-1" />
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Active Deliveries */}
      <div>
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <Package className="w-5 h-5 text-emerald-500" /> Active Deliveries
        </h2>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-emerald-500" /></div>
        ) : active.length === 0 ? (
          <Card className="p-8 text-center">
            <Bike className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-sm">No active deliveries. Stay online to receive orders!</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {active.map(a => (
              <motion.div key={a.id} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                <Card className="cursor-pointer hover:border-emerald-500/30 transition-colors"
                  onClick={() => navigate("/rider/active", { state: { assignmentId: a.id } })}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold text-sm">#{a.food_orders?.order_number}</span>
                          <Badge className={`${statusColors[a.status] || "bg-muted"} text-white text-xs`}>
                            {a.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-sm font-medium">{a.food_restaurants?.name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3" /> {a.food_restaurants?.address || "Pickup location"}
                        </p>
                        {a.dropoff_address && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-500" /> {a.dropoff_address}
                          </p>
                        )}
                      </div>
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Completed */}
      {todayDelivered.length > 0 && (
        <div>
          <h2 className="text-lg font-bold mb-3">Today's Completed</h2>
          <div className="space-y-2">
            {todayDelivered.slice(0, 5).map(a => (
              <Card key={a.id} className="opacity-70">
                <CardContent className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span className="text-sm font-mono">#{a.food_orders?.order_number}</span>
                    <span className="text-xs text-muted-foreground">{a.food_restaurants?.name}</span>
                  </div>
                  {a.rider_earnings > 0 && (
                    <span className="text-sm font-bold text-emerald-500">${a.rider_earnings.toFixed(2)}</span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
