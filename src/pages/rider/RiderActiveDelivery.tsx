import { useState, useEffect, useRef } from "react";
import { useOutletContext, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package, MapPin, Phone, CheckCircle2, Thermometer,
  PackageCheck, Navigation, Loader2, AlertTriangle, ChevronUp,
  Bike, Clock, MessageSquare, Maximize2, Minimize2, Video
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import RiderMapView from "@/components/rider/RiderMapView";
import VideoCallOverlay from "@/components/video/VideoCallOverlay";

const STATUS_FLOW: Record<string, { next: string; label: string; icon: any }> = {
  assigned: { next: "verifying", label: "Arrived at Restaurant", icon: MapPin },
  verifying: { next: "picked_up", label: "All Items Verified – Pick Up", icon: PackageCheck },
  picked_up: { next: "en_route", label: "Start Delivery", icon: Navigation },
  en_route: { next: "arrived", label: "Arrived at Destination", icon: MapPin },
  arrived: { next: "delivered", label: "Confirm Delivered", icon: CheckCircle2 },
};

const STATUS_LABELS: Record<string, { text: string; color: string }> = {
  assigned: { text: "Head to Restaurant", color: "bg-blue-500" },
  verifying: { text: "Verifying Items", color: "bg-yellow-500" },
  picked_up: { text: "Ready to Go", color: "bg-orange-500" },
  en_route: { text: "Delivering", color: "bg-purple-500" },
  arrived: { text: "At Destination", color: "bg-emerald-500" },
  delivered: { text: "Complete", color: "bg-emerald-600" },
};

export default function RiderActiveDelivery() {
  const { rider } = useOutletContext<any>();
  const loc = useLocation();
  const { toast } = useToast();
  const [assignment, setAssignment] = useState<any>(null);
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [riderPos, setRiderPos] = useState<{ latitude: number; longitude: number; heading?: number } | null>(null);
  const [videoCallSession, setVideoCallSession] = useState<string | null>(null);
  const [videoCallTarget, setVideoCallTarget] = useState<string>("");
  const locationInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchActiveAssignment();
    return () => { if (locationInterval.current) clearInterval(locationInterval.current); };
  }, []);

  const fetchActiveAssignment = async () => {
    const targetId = (loc.state as any)?.assignmentId;
    let query = supabase.from("delivery_assignments")
      .select("*, food_orders(*), food_restaurants(name, address, phone, latitude, longitude)")
      .eq("rider_id", rider.id);
    if (targetId) query = query.eq("id", targetId);
    else query = query.not("status", "in", '("delivered","cancelled")');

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
    const { data } = await supabase.from("food_order_items").select("*").eq("order_id", orderId);
    if (data) setOrderItems(data);
  };

  const fetchVerifications = async (assignmentId: string) => {
    const { data } = await supabase.from("delivery_verifications").select("*").eq("assignment_id", assignmentId);
    if (data) setVerifications(data);
  };

  const startLocationTracking = (assignmentId: string) => {
    if (locationInterval.current) clearInterval(locationInterval.current);
    const sendLocation = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude, accuracy, heading, speed } = pos.coords;
        setRiderPos({ latitude, longitude, heading: heading || undefined });
        await supabase.from("delivery_location_updates").insert({
          assignment_id: assignmentId, rider_id: rider.id,
          latitude, longitude, accuracy, heading: heading || null, speed: speed || null,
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
        verifications.some(v => v.order_item_id === item.id && v.is_verified));
      if (!allVerified) {
        toast({ title: "Verify all items first", variant: "destructive" });
        setSheetExpanded(true);
        return;
      }
    }
    const updates: any = { status: newStatus };
    if (newStatus === "picked_up") updates.actual_pickup_at = new Date().toISOString();
    if (newStatus === "delivered") updates.actual_delivery_at = new Date().toISOString();
    if (notes) updates.rider_notes = notes;

    const { error } = await supabase.from("delivery_assignments").update(updates).eq("id", assignment.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }

    const orderStatusMap: Record<string, string> = {
      picked_up: "picked_up", en_route: "en_route", arrived: "arriving", delivered: "delivered",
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
    if (newStatus === "delivered" && locationInterval.current) clearInterval(locationInterval.current);
  };

  const verifyItem = async (item: any, checked: boolean, conditionNotes?: string) => {
    const existing = verifications.find(v => v.order_item_id === item.id);
    if (existing) {
      await supabase.from("delivery_verifications")
        .update({ is_verified: checked, condition_notes: conditionNotes || existing.condition_notes })
        .eq("id", existing.id);
    } else {
      await supabase.from("delivery_verifications").insert({
        assignment_id: assignment.id, rider_id: rider.id, order_item_id: item.id,
        item_name: item.item_name, is_verified: checked, condition_notes: conditionNotes || null,
      });
    }
    fetchVerifications(assignment.id);
  };

  const startVideoCall = async (targetUserId: string, targetName: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user || !assignment) return;
    const { data, error } = await supabase.from("video_call_sessions").insert({
      caller_id: session.user.id,
      callee_id: targetUserId,
      assignment_id: assignment.id,
      status: "ringing",
    }).select().single();
    if (data) {
      setVideoCallSession(data.id);
      setVideoCallTarget(targetName);
    } else if (error) {
      toast({ title: "Failed to start call", description: error.message, variant: "destructive" });
    }
  };

  if (loading) return (
    <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-emerald-500" /></div>
  );

  if (!assignment) return (
    <div className="text-center py-16">
      <Bike className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
      <p className="text-muted-foreground">No active delivery. Go to dashboard for assignments.</p>
    </div>
  );

  const flow = STATUS_FLOW[assignment.status];
  const statusInfo = STATUS_LABELS[assignment.status] || { text: assignment.status, color: "bg-muted" };
  const allVerified = orderItems.every(item =>
    verifications.some(v => v.order_item_id === item.id && v.is_verified));
  const showVerification = assignment.status === "verifying" || (sheetExpanded && assignment.status !== "delivered");

  const pickupCoords = assignment.food_restaurants?.latitude && assignment.food_restaurants?.longitude
    ? { lat: Number(assignment.food_restaurants.latitude), lng: Number(assignment.food_restaurants.longitude) }
    : null;
  const dropoffCoords = assignment.dropoff_latitude && assignment.dropoff_longitude
    ? { lat: Number(assignment.dropoff_latitude), lng: Number(assignment.dropoff_longitude) }
    : null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background">
      {/* Map */}
      <div className="flex-1 relative">
        <RiderMapView
          riderLocation={riderPos}
          pickupCoords={pickupCoords}
          dropoffCoords={dropoffCoords}
          status={assignment.status}
          pickupLabel={assignment.food_restaurants?.name}
          dropoffLabel={assignment.dropoff_address || "Customer"}
        />

        {/* Top bar overlay */}
        <div className="absolute top-0 left-0 right-0 p-3 flex items-center justify-between pointer-events-none">
          <div className="pointer-events-auto bg-card/90 backdrop-blur-xl rounded-2xl px-4 py-2 shadow-lg border flex items-center gap-3">
            <Badge className={`${statusInfo.color} text-white text-xs font-bold`}>
              {statusInfo.text}
            </Badge>
            <span className="font-mono text-sm font-bold">#{assignment.food_orders?.order_number}</span>
          </div>
          {assignment.estimated_delivery_at && (
            <div className="pointer-events-auto bg-card/90 backdrop-blur-xl rounded-2xl px-3 py-2 shadow-lg border flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-bold">
                {new Date(assignment.estimated_delivery_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          )}
        </div>

        {/* Recenter button */}
        {riderPos && (
          <button
            onClick={() => {}}
            className="absolute bottom-4 right-4 w-10 h-10 bg-card/90 backdrop-blur rounded-xl shadow-lg border flex items-center justify-center"
          >
            <Navigation className="w-4 h-4 text-foreground" />
          </button>
        )}
      </div>

      {/* Bottom Sheet */}
      <motion.div
        className="bg-card border-t rounded-t-3xl shadow-2xl overflow-hidden"
        animate={{ height: sheetExpanded ? "65vh" : "auto" }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
      >
        {/* Handle */}
        <button
          onClick={() => setSheetExpanded(!sheetExpanded)}
          className="w-full flex flex-col items-center pt-2 pb-1"
        >
          <div className="w-10 h-1 rounded-full bg-muted-foreground/30 mb-2" />
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            {sheetExpanded ? <Minimize2 className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            {sheetExpanded ? "Collapse" : "Details"}
          </div>
        </button>

        <div className="px-4 pb-4 overflow-y-auto max-h-[60vh] space-y-3">
          {/* Restaurant & Dropoff info */}
          <div className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className="w-3 h-3 rounded-full bg-orange-500 border-2 border-card" />
              <div className="w-0.5 flex-1 bg-border" />
              <div className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-card" />
            </div>
            <div className="flex-1 space-y-2">
              <div>
                <p className="text-xs text-muted-foreground">PICKUP</p>
                <p className="text-sm font-semibold">{assignment.food_restaurants?.name}</p>
                <p className="text-xs text-muted-foreground">{assignment.food_restaurants?.address}</p>
                {assignment.food_restaurants?.phone && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <a href={`tel:${assignment.food_restaurants.phone}`} className="inline-flex items-center gap-1 text-xs text-emerald-500">
                      <Phone className="w-3 h-3" /> Call
                    </a>
                    <button onClick={() => startVideoCall(assignment.food_orders?.user_id, assignment.food_restaurants?.name || "Restaurant")}
                      className="inline-flex items-center gap-1 text-xs text-purple-500 hover:text-purple-400">
                      <Video className="w-3 h-3" /> Video
                    </button>
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">DROPOFF</p>
                <p className="text-sm font-semibold">{assignment.dropoff_address || "Customer location"}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-emerald-500">${assignment.food_orders?.total?.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">{orderItems.length} items</p>
            </div>
          </div>

          {/* Verification Section (when expanded or verifying) */}
          <AnimatePresence>
            {showVerification && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                <Card className="border-yellow-500/30 bg-yellow-500/5">
                  <CardHeader className="pb-2 px-3 pt-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <PackageCheck className="w-4 h-4 text-yellow-500" /> Item Verification
                      {allVerified && <Badge className="bg-emerald-500 text-white text-[10px]">All ✓</Badge>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-3 pb-3 space-y-2">
                    {orderItems.map(item => {
                      const v = verifications.find(ver => ver.order_item_id === item.id);
                      return (
                        <div key={item.id} className={`p-2.5 rounded-xl border transition-colors ${
                          v?.is_verified ? "bg-emerald-500/10 border-emerald-500/30" : "bg-card border-border"
                        }`}>
                          <div className="flex items-start gap-2.5">
                            <Checkbox checked={v?.is_verified || false}
                              onCheckedChange={(checked) => verifyItem(item, checked as boolean)} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium truncate">{item.item_name}</p>
                                <span className="text-xs text-muted-foreground ml-2">x{item.quantity}</span>
                              </div>
                              {item.special_instructions && (
                                <p className="text-[11px] text-amber-600 mt-0.5">📝 {item.special_instructions}</p>
                              )}
                              <div className="flex gap-1.5 mt-1.5">
                                <Button variant="outline" size="sm" className="h-6 text-[10px] rounded-lg px-2"
                                  onClick={() => {
                                    const note = prompt("Add condition note:");
                                    if (note) verifyItem(item, v?.is_verified || false, note);
                                  }}>
                                  <MessageSquare className="w-2.5 h-2.5 mr-1" /> Note
                                </Button>
                                <Button variant="outline" size="sm" className="h-6 text-[10px] rounded-lg px-2"
                                  onClick={() => {
                                    verifyItem(item, v?.is_verified || false,
                                      `${v?.condition_notes || ""} [OK]`);
                                    toast({ title: "Quality check logged" });
                                  }}>
                                  <Thermometer className="w-2.5 h-2.5 mr-1" /> OK
                                </Button>
                              </div>
                              {v?.condition_notes && (
                                <p className="text-[10px] text-muted-foreground mt-1 italic">{v.condition_notes}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notes */}
          {sheetExpanded && assignment.status !== "delivered" && (
            <Textarea placeholder="Delivery notes (optional)..." value={notes}
              onChange={e => setNotes(e.target.value)} className="min-h-[50px] text-sm" />
          )}
        </div>

        {/* Action Button - always visible */}
        {flow && (
          <div className="px-4 pb-6 pt-2 bg-gradient-to-t from-card via-card to-transparent">
            {assignment.status === "verifying" && !allVerified && (
              <p className="text-xs text-center text-yellow-600 mb-2">
                <AlertTriangle className="w-3 h-3 inline mr-1" />Verify all items first
              </p>
            )}
            <motion.div whileTap={{ scale: 0.97 }}>
              <Button
                className="w-full h-14 rounded-2xl text-lg font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-500/20"
                onClick={() => updateStatus(flow.next)}
                disabled={assignment.status === "verifying" && !allVerified}
              >
                <flow.icon className="w-5 h-5 mr-2" />
                {flow.label}
              </Button>
            </motion.div>
          </div>
        )}

        {assignment.status === "delivered" && (
          <div className="px-4 pb-6 pt-2 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
            <p className="font-bold text-lg">Delivery Complete!</p>
            <p className="text-sm text-muted-foreground">Great job 🎉</p>
          </div>
        )}
      </motion.div>

      {/* Video Call Overlay */}
      <AnimatePresence>
        {videoCallSession && (
          <VideoCallOverlay
            sessionId={videoCallSession}
            userId={rider.user_id}
            isCaller={true}
            calleeName={videoCallTarget}
            onClose={() => setVideoCallSession(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
