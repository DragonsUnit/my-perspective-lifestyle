import { useState, useEffect, useRef } from "react";
import { useOutletContext, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package, MapPin, Phone, CheckCircle2, Camera, Thermometer,
  PackageCheck, Navigation, Loader2, AlertTriangle, ChevronDown, ChevronUp,
  Bike, Clock, MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const STATUS_FLOW: Record<string, { next: string; label: string; icon: any }> = {
  assigned: { next: "verifying", label: "Arrived at Restaurant", icon: MapPin },
  verifying: { next: "picked_up", label: "All Items Verified – Pick Up", icon: PackageCheck },
  picked_up: { next: "en_route", label: "Start Delivery", icon: Navigation },
  en_route: { next: "arrived", label: "Arrived at Destination", icon: MapPin },
  arrived: { next: "delivered", label: "Confirm Delivered", icon: CheckCircle2 },
};

export default function RiderActiveDelivery() {
  const { rider } = useOutletContext<any>();
  const location = useLocation();
  const { toast } = useToast();
  const [assignment, setAssignment] = useState<any>(null);
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showVerification, setShowVerification] = useState(false);
  const [notes, setNotes] = useState("");
  const locationInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchActiveAssignment();
    return () => {
      if (locationInterval.current) clearInterval(locationInterval.current);
    };
  }, []);

  const fetchActiveAssignment = async () => {
    const targetId = (location.state as any)?.assignmentId;
    let query = supabase.from("delivery_assignments")
      .select("*, food_orders(*), food_restaurants(name, address, phone, latitude, longitude)")
      .eq("rider_id", rider.id);

    if (targetId) {
      query = query.eq("id", targetId);
    } else {
      query = query.not("status", "in", '("delivered","cancelled")');
    }

    const { data } = await query.order("created_at", { ascending: false }).limit(1).single();

    if (data) {
      setAssignment(data);
      fetchOrderItems(data.order_id);
      fetchVerifications(data.id);
      startLocationTracking(data.id);
    }
    setLoading(false);
  };

  const fetchOrderItems = async (orderId: string) => {
    const { data } = await supabase.from("food_order_items")
      .select("*").eq("order_id", orderId);
    if (data) setOrderItems(data);
  };

  const fetchVerifications = async (assignmentId: string) => {
    const { data } = await supabase.from("delivery_verifications")
      .select("*").eq("assignment_id", assignmentId);
    if (data) setVerifications(data);
  };

  const startLocationTracking = (assignmentId: string) => {
    if (locationInterval.current) clearInterval(locationInterval.current);

    const sendLocation = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude, accuracy, heading, speed } = pos.coords;
        await supabase.from("delivery_location_updates").insert({
          assignment_id: assignmentId,
          rider_id: rider.id,
          latitude, longitude, accuracy,
          heading: heading || null,
          speed: speed || null,
        });
        await supabase.from("delivery_riders").update({
          current_latitude: latitude, current_longitude: longitude,
        }).eq("id", rider.id);
      }, () => {}, { enableHighAccuracy: true, timeout: 10000 });
    };

    sendLocation();
    locationInterval.current = setInterval(sendLocation, 15000);
  };

  const updateStatus = async (newStatus: string) => {
    if (!assignment) return;

    if (newStatus === "picked_up") {
      const allVerified = orderItems.every(item =>
        verifications.some(v => v.order_item_id === item.id && v.is_verified)
      );
      if (!allVerified) {
        toast({ title: "Verify all items first", description: "Please check each item before pickup.", variant: "destructive" });
        setShowVerification(true);
        return;
      }
    }

    const updates: any = { status: newStatus };
    if (newStatus === "picked_up") updates.actual_pickup_at = new Date().toISOString();
    if (newStatus === "delivered") updates.actual_delivery_at = new Date().toISOString();
    if (notes) updates.rider_notes = notes;

    const { error } = await supabase.from("delivery_assignments")
      .update(updates).eq("id", assignment.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      // Also update the food_orders status
      const orderStatusMap: Record<string, string> = {
        picked_up: "picked_up",
        en_route: "en_route",
        arrived: "arriving",
        delivered: "delivered",
      };
      if (orderStatusMap[newStatus]) {
        await supabase.from("food_orders").update({
          status: orderStatusMap[newStatus],
          ...(newStatus === "delivered" ? { delivered_at: new Date().toISOString() } : {}),
          ...(newStatus === "picked_up" ? { picked_up_at: new Date().toISOString() } : {}),
        }).eq("id", assignment.order_id);
      }

      toast({ title: `Status: ${newStatus.replace("_", " ")}` });
      setAssignment({ ...assignment, status: newStatus, ...updates });

      if (newStatus === "delivered" && locationInterval.current) {
        clearInterval(locationInterval.current);
      }
    }
  };

  const verifyItem = async (item: any, checked: boolean, conditionNotes?: string) => {
    const existing = verifications.find(v => v.order_item_id === item.id);

    if (existing) {
      await supabase.from("delivery_verifications")
        .update({ is_verified: checked, condition_notes: conditionNotes || existing.condition_notes })
        .eq("id", existing.id);
    } else {
      await supabase.from("delivery_verifications").insert({
        assignment_id: assignment.id,
        rider_id: rider.id,
        order_item_id: item.id,
        item_name: item.item_name,
        is_verified: checked,
        condition_notes: conditionNotes || null,
      });
    }

    fetchVerifications(assignment.id);
  };

  if (loading) return (
    <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-emerald-500" /></div>
  );

  if (!assignment) return (
    <div className="text-center py-16">
      <Bike className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
      <p className="text-muted-foreground">No active delivery. Go to dashboard to wait for assignments.</p>
    </div>
  );

  const flow = STATUS_FLOW[assignment.status];
  const allVerified = orderItems.every(item =>
    verifications.some(v => v.order_item_id === item.id && v.is_verified)
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Order Header */}
      <Card className="border-emerald-500/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="font-mono font-bold">#{assignment.food_orders?.order_number}</span>
              <Badge className="ml-2 bg-emerald-500 text-white">{assignment.status.replace("_", " ")}</Badge>
            </div>
            <p className="text-sm font-bold text-emerald-500">${assignment.food_orders?.total?.toFixed(2)}</p>
          </div>

          {/* Restaurant info */}
          <div className="bg-muted/50 rounded-xl p-3 mb-3">
            <p className="text-xs text-muted-foreground mb-1">PICKUP FROM</p>
            <p className="font-semibold text-sm">{assignment.food_restaurants?.name}</p>
            <p className="text-xs text-muted-foreground">{assignment.food_restaurants?.address}</p>
            {assignment.food_restaurants?.phone && (
              <a href={`tel:${assignment.food_restaurants.phone}`}
                className="inline-flex items-center gap-1 text-xs text-emerald-500 mt-1">
                <Phone className="w-3 h-3" /> Call Restaurant
              </a>
            )}
          </div>

          {/* Delivery info */}
          {assignment.dropoff_address && (
            <div className="bg-emerald-500/5 rounded-xl p-3">
              <p className="text-xs text-muted-foreground mb-1">DELIVER TO</p>
              <p className="text-sm">{assignment.dropoff_address}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Item Verification */}
      {(assignment.status === "verifying" || showVerification) && (
        <Card className="border-yellow-500/30 bg-yellow-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-yellow-500" /> Item Verification
              {allVerified && <Badge className="bg-emerald-500 text-white text-xs">All Verified ✓</Badge>}
            </CardTitle>
            <p className="text-xs text-muted-foreground">Check each item before pickup. Note any issues.</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {orderItems.map(item => {
              const v = verifications.find(ver => ver.order_item_id === item.id);
              return (
                <motion.div key={item.id} layout
                  className={`p-3 rounded-xl border transition-colors ${
                    v?.is_verified ? "bg-emerald-500/10 border-emerald-500/30" : "bg-card border-border"
                  }`}>
                  <div className="flex items-start gap-3">
                    <Checkbox checked={v?.is_verified || false}
                      onCheckedChange={(checked) => verifyItem(item, checked as boolean)} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">{item.item_name}</p>
                        <span className="text-xs text-muted-foreground">x{item.quantity}</span>
                      </div>
                      {item.special_instructions && (
                        <p className="text-xs text-amber-600 mt-1">📝 {item.special_instructions}</p>
                      )}
                      <div className="flex gap-2 mt-2">
                        <Button variant="outline" size="sm" className="h-7 text-xs rounded-lg"
                          onClick={() => {
                            const note = prompt("Add condition note:");
                            if (note) verifyItem(item, v?.is_verified || false, note);
                          }}>
                          <MessageSquare className="w-3 h-3 mr-1" /> Note
                        </Button>
                        <Button variant="outline" size="sm" className="h-7 text-xs rounded-lg"
                          onClick={() => {
                            verifyItem(item, v?.is_verified || false,
                              `${v?.condition_notes || ""} [Packaging: OK, Temp: OK]`);
                            toast({ title: "Quality check logged" });
                          }}>
                          <Thermometer className="w-3 h-3 mr-1" /> Quality OK
                        </Button>
                      </div>
                      {v?.condition_notes && (
                        <p className="text-xs text-muted-foreground mt-1 italic">{v.condition_notes}</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Order Items Summary (when not verifying) */}
      {assignment.status !== "verifying" && !showVerification && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Package className="w-4 h-4" /> Order Items ({orderItems.length})
              </span>
              <Button variant="ghost" size="sm" onClick={() => setShowVerification(!showVerification)}>
                View Items
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {orderItems.map(item => (
                <div key={item.id} className="flex items-center justify-between text-sm py-1">
                  <span>{item.quantity}x {item.item_name}</span>
                  <span className="text-muted-foreground">${item.subtotal?.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rider Notes */}
      <Card>
        <CardContent className="p-4">
          <Textarea placeholder="Add delivery notes (optional)..." value={notes}
            onChange={e => setNotes(e.target.value)} className="min-h-[60px]" />
        </CardContent>
      </Card>

      {/* Action Button */}
      {flow && (
        <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
          <Button className="w-full h-14 rounded-2xl text-lg font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg"
            onClick={() => updateStatus(flow.next)}
            disabled={assignment.status === "verifying" && !allVerified}>
            <flow.icon className="w-5 h-5 mr-2" />
            {flow.label}
          </Button>
          {assignment.status === "verifying" && !allVerified && (
            <p className="text-xs text-center text-yellow-600 mt-2">
              <AlertTriangle className="w-3 h-3 inline mr-1" />
              Verify all items before proceeding
            </p>
          )}
        </motion.div>
      )}

      {assignment.status === "delivered" && (
        <Card className="bg-emerald-500/10 border-emerald-500/30 text-center p-6">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
          <p className="font-bold text-lg">Delivery Complete!</p>
          <p className="text-sm text-muted-foreground">Great job. Head back to dashboard for more orders.</p>
        </Card>
      )}
    </motion.div>
  );
}
