import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, ShieldCheck, ShieldAlert, Star, Car, Route, MessageSquare,
  Heart, X, CheckCircle, AlertTriangle, BadgeCheck, Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface DriverSafetyBadgeProps {
  safetyScore: number;
  verificationLevel: string;
  totalSafetyRatings: number;
  safetyBadges: string[];
  backgroundCheckDate?: string;
  vehicleInspectionDate?: string;
  compact?: boolean;
}

const VERIFICATION_CONFIG: Record<string, { label: string; color: string; icon: typeof Shield }> = {
  basic: { label: "Basic", color: "text-muted-foreground", icon: Shield },
  verified: { label: "Verified", color: "text-blue-500", icon: ShieldCheck },
  premium: { label: "Premium", color: "text-primary", icon: ShieldCheck },
  elite: { label: "Elite", color: "text-secondary", icon: BadgeCheck },
};

export const DriverSafetyBadge = ({
  safetyScore, verificationLevel, totalSafetyRatings, safetyBadges,
  backgroundCheckDate, vehicleInspectionDate, compact = false,
}: DriverSafetyBadgeProps) => {
  const [expanded, setExpanded] = useState(false);
  const config = VERIFICATION_CONFIG[verificationLevel] || VERIFICATION_CONFIG.basic;
  const Icon = config.icon;

  const scoreColor = safetyScore >= 4.5 ? "text-green-500" :
    safetyScore >= 3.5 ? "text-primary" :
    safetyScore >= 2.5 ? "text-yellow-500" : "text-destructive";

  const scoreLabel = safetyScore >= 4.5 ? "Excellent" :
    safetyScore >= 3.5 ? "Good" :
    safetyScore >= 2.5 ? "Average" : "Below Average";

  if (compact) {
    return (
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-[10px] font-medium"
      >
        <Icon className={cn("w-3 h-3", config.color)} />
        <span className={scoreColor}>{safetyScore.toFixed(1)}</span>
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 p-2.5 rounded-xl border border-border/50 bg-background/60 hover:border-primary/30 transition-all"
      >
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", 
          verificationLevel === "elite" ? "bg-secondary/10" : "bg-primary/10"
        )}>
          <Icon className={cn("w-4 h-4", config.color)} />
        </div>
        <div className="flex-1 text-left">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold">{config.label}</span>
            <span className={cn("text-xs font-bold", scoreColor)}>{safetyScore.toFixed(1)}/5</span>
            <span className="text-[9px] text-muted-foreground">({totalSafetyRatings} reviews)</span>
          </div>
          <p className={cn("text-[10px]", scoreColor)}>{scoreLabel} Safety Score</p>
        </div>
        {safetyBadges?.length > 0 && (
          <div className="flex -space-x-1">
            {safetyBadges.slice(0, 3).map((badge, i) => (
              <span key={i} className="text-[10px] bg-muted rounded-full px-1.5 py-0.5 border border-background">
                {badge === "safe_driver" ? "🛡️" : badge === "5_star" ? "⭐" : badge === "eco" ? "🌿" : "✅"}
              </span>
            ))}
          </div>
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 rounded-xl border border-border/50 bg-muted/30 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                {backgroundCheckDate && (
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    <span>Background checked</span>
                  </div>
                )}
                {vehicleInspectionDate && (
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <Car className="w-3 h-3 text-green-500" />
                    <span>Vehicle inspected</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-[10px]">
                  <Shield className="w-3 h-3 text-primary" />
                  <span>GPS tracked rides</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <AlertTriangle className="w-3 h-3 text-primary" />
                  <span>SOS button active</span>
                </div>
              </div>
              {safetyBadges?.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1 border-t border-border/30">
                  {safetyBadges.map((badge, i) => (
                    <span key={i} className="text-[9px] px-2 py-0.5 rounded-full bg-background border border-border/50">
                      {badge.replace(/_/g, " ")}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Rating submission dialog after ride completion
interface SafetyRatingFormProps {
  driverId: string;
  rideId: string;
  driverName: string;
  isOpen: boolean;
  onClose: () => void;
}

const CRITERIA = [
  { key: "driving_safety", label: "Driving Safety", icon: Shield, desc: "Speed, braking, lane discipline" },
  { key: "vehicle_condition", label: "Vehicle Condition", icon: Car, desc: "Cleanliness, maintenance, comfort" },
  { key: "route_adherence", label: "Route Adherence", icon: Route, desc: "Followed agreed route" },
  { key: "communication", label: "Communication", icon: MessageSquare, desc: "Polite, responsive, clear" },
  { key: "comfort_level", label: "Comfort & Care", icon: Heart, desc: "Music, AC, smooth ride" },
];

const SAFETY_CONCERNS = [
  "Speeding", "Phone while driving", "Aggressive driving", "Dirty vehicle",
  "Wrong route", "Rude behavior", "Uncomfortable ride", "Unsafe pickup/drop",
];

export const SafetyRatingForm = ({ driverId, rideId, driverName, isOpen, onClose }: SafetyRatingFormProps) => {
  const { user } = useAuth();
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [overall, setOverall] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [concerns, setConcerns] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!user || overall === 0) return;
    setSubmitting(true);
    try {
      await supabase.from("driver_safety_ratings").insert({
        driver_id: driverId,
        ride_id: rideId,
        rated_by: user.id,
        overall_score: overall,
        driving_safety: ratings.driving_safety || null,
        vehicle_condition: ratings.vehicle_condition || null,
        route_adherence: ratings.route_adherence || null,
        communication: ratings.communication || null,
        comfort_level: ratings.comfort_level || null,
        feedback: feedback || null,
        safety_concerns: concerns,
      } as any);
      toast.success("Safety rating submitted! 🛡️");
      onClose();
    } catch (e) {
      toast.error("Failed to submit rating");
    }
    setSubmitting(false);
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-40 bg-background/95 backdrop-blur-xl flex flex-col overflow-auto"
    >
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold">Rate your ride safety</h3>
          <p className="text-[10px] text-muted-foreground">How safe was your ride with {driverName}?</p>
        </div>
        <Button size="icon" variant="ghost" onClick={onClose} className="h-8 w-8">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 p-4 space-y-5 overflow-auto">
        {/* Overall */}
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Overall Safety</p>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onClick={() => setOverall(s)} className="p-0.5">
                <Star className={cn("w-8 h-8 transition-all", s <= overall ? "text-secondary fill-secondary" : "text-muted-foreground/30")} />
              </button>
            ))}
            {overall > 0 && (
              <span className="text-xs font-semibold ml-2">
                {overall >= 5 ? "Excellent!" : overall >= 4 ? "Great" : overall >= 3 ? "Good" : overall >= 2 ? "Fair" : "Poor"}
              </span>
            )}
          </div>
        </div>

        {/* Criteria */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Detailed Ratings</p>
          {CRITERIA.map((c) => (
            <div key={c.key} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center">
                <c.icon className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium">{c.label}</p>
                <p className="text-[9px] text-muted-foreground">{c.desc}</p>
              </div>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setRatings(prev => ({ ...prev, [c.key]: s }))} className="p-0.5">
                    <Star className={cn("w-4 h-4", s <= (ratings[c.key] || 0) ? "text-secondary fill-secondary" : "text-muted-foreground/20")} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Safety concerns */}
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Any safety concerns?</p>
          <div className="flex flex-wrap gap-1.5">
            {SAFETY_CONCERNS.map((sc) => (
              <button
                key={sc}
                onClick={() => setConcerns(prev => prev.includes(sc) ? prev.filter(c => c !== sc) : [...prev, sc])}
                className={cn(
                  "text-[10px] px-2.5 py-1 rounded-full border transition-all",
                  concerns.includes(sc) ? "bg-destructive/10 border-destructive/30 text-destructive" : "border-border/50 hover:border-primary/30"
                )}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>

        {/* Feedback */}
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Additional feedback</p>
          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Tell us more about your ride experience..."
            className="text-sm rounded-xl resize-none h-20"
          />
        </div>
      </div>

      <div className="p-4 border-t border-border/50">
        <Button
          onClick={submit}
          disabled={overall === 0 || submitting}
          className="w-full h-11 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold"
        >
          {submitting ? "Submitting..." : "Submit Safety Rating"}
        </Button>
      </div>
    </motion.div>
  );
};

export default DriverSafetyBadge;
