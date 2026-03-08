import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bike, MapPin, Clock, CheckCircle2, Package, Phone, ChefHat,
  Navigation, Loader2, ArrowLeft, Star, MessageSquare, Video
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import VideoCallOverlay from "@/components/video/VideoCallOverlay";
import IncomingCallBanner from "@/components/video/IncomingCallBanner";

const STEPS = [
  { key: "confirmed", label: "Order Confirmed", icon: CheckCircle2 },
  { key: "preparing", label: "Being Prepared", icon: ChefHat },
  { key: "verifying", label: "Rider Verifying", icon: Package },
  { key: "picked_up", label: "Picked Up", icon: Package },
  { key: "en_route", label: "On the Way", icon: Bike },
  { key: "arrived", label: "Arriving", icon: MapPin },
  { key: "delivered", label: "Delivered", icon: CheckCircle2 },
];

export default function DeliveryTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [assignment, setAssignment] = useState<any>(null);
  const [riderLocation, setRiderLocation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [videoCallSession, setVideoCallSession] = useState<string | null>(null);
  const [videoCallTarget, setVideoCallTarget] = useState("");

  useEffect(() => {
    if (!orderId) return;
    fetchData();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) setCurrentUserId(session.user.id);
    });

    // Realtime subscription for assignment updates
    const ch1 = supabase.channel(`track-assignment-${orderId}`)
      .on("postgres_changes", {
        event: "*", schema: "public", table: "delivery_assignments",
        filter: `order_id=eq.${orderId}`,
      }, (payload) => {
        if (payload.new) setAssignment(payload.new);
      })
      .subscribe();

    return () => { supabase.removeChannel(ch1); };
  }, [orderId]);

  useEffect(() => {
    if (!assignment?.id) return;

    // Realtime subscription for location updates
    const ch2 = supabase.channel(`track-location-${assignment.id}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "delivery_location_updates",
        filter: `assignment_id=eq.${assignment.id}`,
      }, (payload) => {
        if (payload.new) setRiderLocation(payload.new);
      })
      .subscribe();

    // Fetch latest location
    supabase.from("delivery_location_updates")
      .select("*").eq("assignment_id", assignment.id)
      .order("created_at", { ascending: false }).limit(1).single()
      .then(({ data }) => { if (data) setRiderLocation(data); });

    return () => { supabase.removeChannel(ch2); };
  }, [assignment?.id]);

  const fetchData = async () => {
    const { data: orderData } = await supabase.from("food_orders")
      .select("*, food_restaurants(name, address, phone)")
      .eq("id", orderId).single();
    if (orderData) setOrder(orderData);

    const { data: assignData } = await supabase.from("delivery_assignments")
      .select("*, delivery_riders(full_name, phone, vehicle_type, rating, avatar_url)")
      .eq("order_id", orderId!).order("created_at", { ascending: false }).limit(1).single();
    if (assignData) setAssignment(assignData);

    setLoading(false);
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!order) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <p className="text-muted-foreground">Order not found</p>
    </div>
  );

  const currentStep = STEPS.findIndex(s => s.key === (assignment?.status || order.status));
  const progress = Math.max(0, ((currentStep + 1) / STEPS.length) * 100);

  const getCompanionMessage = () => {
    switch (assignment?.status || order.status) {
      case "pending": return "🍳 Your order is being reviewed by the restaurant...";
      case "confirmed": return "✅ Great news! The restaurant accepted your order!";
      case "preparing": return "👨‍🍳 Your meal is being freshly prepared with love!";
      case "verifying": return "🔍 Your rider is checking every item for quality!";
      case "picked_up": return "📦 All items verified! Your rider has your meal.";
      case "en_route": return "🛵 Your meal is on its way! Almost there...";
      case "arrived": return "🎉 Your rider just arrived! Time to enjoy!";
      case "delivered": return "✨ Bon appétit! We hope you love your meal!";
      default: return "🍽️ Tracking your order...";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/90 backdrop-blur-xl border-b px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => navigate("/food/orders")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="text-center">
            <p className="font-bold text-sm">Order #{order.order_number}</p>
            <p className="text-xs text-muted-foreground">{order.food_restaurants?.name}</p>
          </div>
          <div className="w-9" />
        </div>
      </header>

      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Companion Message */}
        <motion.div key={assignment?.status || order.status}
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-primary/10 border border-primary/20 rounded-2xl p-4 text-center">
          <p className="text-lg font-medium">{getCompanionMessage()}</p>
        </motion.div>

        {/* Progress */}
        <Card>
          <CardContent className="p-4">
            <Progress value={progress} className="h-2 mb-4" />
            <div className="space-y-3">
              {STEPS.map((step, i) => {
                const isActive = i === currentStep;
                const isDone = i < currentStep;
                const isPending = i > currentStep;
                return (
                  <motion.div key={step.key}
                    animate={isActive ? { x: [0, 4, 0] } : {}}
                    transition={{ repeat: isActive ? Infinity : 0, duration: 2 }}
                    className={`flex items-center gap-3 py-1.5 px-3 rounded-xl transition-colors ${
                      isActive ? "bg-primary/10 border border-primary/20" :
                      isDone ? "opacity-60" : "opacity-30"
                    }`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isDone ? "bg-emerald-500 text-white" :
                      isActive ? "bg-primary text-primary-foreground" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {isDone ? <CheckCircle2 className="w-4 h-4" /> : <step.icon className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${isActive ? "text-foreground" : ""}`}>{step.label}</p>
                      {isActive && assignment?.estimated_delivery_at && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          ETA: {new Date(assignment.estimated_delivery_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Rider Info */}
        {assignment?.delivery_riders && (
          <Card className="border-emerald-500/20">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-2">YOUR RIDER</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                    <Bike className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div>
                    <p className="font-bold">{assignment.delivery_riders.full_name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Star className="w-3 h-3 text-yellow-500" />
                      {assignment.delivery_riders.rating?.toFixed(1)} ·
                      <span className="capitalize">{assignment.delivery_riders.vehicle_type}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {assignment.delivery_riders.phone && (
                    <a href={`tel:${assignment.delivery_riders.phone}`}>
                      <Button variant="outline" size="icon" className="rounded-xl">
                        <Phone className="w-4 h-4" />
                      </Button>
                    </a>
                  )}
                  {currentUserId && (
                    <Button variant="outline" size="icon" className="rounded-xl border-purple-500/30 text-purple-500 hover:bg-purple-500/10"
                      onClick={async () => {
                        const riderUserId = assignment.delivery_riders?.user_id || assignment.rider_id;
                        // We need the rider's user_id - fetch it
                        const { data: riderData } = await supabase.from("delivery_riders")
                          .select("user_id").eq("id", assignment.rider_id).single();
                        if (!riderData) return;
                        const { data } = await supabase.from("video_call_sessions").insert({
                          caller_id: currentUserId,
                          callee_id: riderData.user_id,
                          assignment_id: assignment.id,
                          status: "ringing",
                        }).select().single();
                        if (data) {
                          setVideoCallSession(data.id);
                          setVideoCallTarget(assignment.delivery_riders.full_name);
                        }
                      }}>
                      <Video className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Live location indicator */}
              {riderLocation && ["en_route", "arrived", "picked_up"].includes(assignment.status) && (
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="mt-3 flex items-center gap-2 text-xs text-emerald-600 bg-emerald-500/10 rounded-xl p-2">
                  <Navigation className="w-3 h-3" />
                  Live tracking active · Last update {new Date(riderLocation.created_at).toLocaleTimeString()}
                </motion.div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Order Summary */}
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-2">ORDER DETAILS</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">Total</span>
              <span className="font-bold text-primary">${order.total?.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-muted-foreground">Type</span>
              <Badge variant="outline" className="text-xs capitalize">{order.order_type}</Badge>
            </div>
            {order.special_instructions && (
              <p className="text-xs text-amber-600 mt-2">📝 {order.special_instructions}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Incoming call listener */}
      {currentUserId && <IncomingCallBanner userId={currentUserId} />}

      {/* Video call overlay */}
      <AnimatePresence>
        {videoCallSession && currentUserId && (
          <VideoCallOverlay
            sessionId={videoCallSession}
            userId={currentUserId}
            isCaller={true}
            calleeName={videoCallTarget}
            onClose={() => setVideoCallSession(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
