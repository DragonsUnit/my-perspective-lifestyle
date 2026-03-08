import { useState } from "react";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, Languages, UtensilsCrossed, HeartPulse, Brain,
  AlertTriangle, Map, CalendarDays, Handshake, MessageSquareText, Shield
} from "lucide-react";

const features = [
  { id: "ai-planner", name: "AI Trip Planner", description: "AI-powered itinerary generation", icon: Sparkles, enabled: true },
  { id: "translator", name: "AI Translator", description: "Real-time language translation", icon: Languages, enabled: true },
  { id: "food-companion", name: "Food Companion", description: "Dietary-aware food recommendations", icon: UtensilsCrossed, enabled: true },
  { id: "health-advisor", name: "Health Advisor", description: "Travel health recommendations", icon: HeartPulse, enabled: true },
  { id: "sentiment", name: "Sentiment Engine", description: "Review sentiment analysis", icon: Brain, enabled: true },
  { id: "disruptions", name: "Disruption Alerts", description: "Travel disruption monitoring", icon: AlertTriangle, enabled: true },
  { id: "travel-map", name: "Travel Map", description: "Interactive exploration map", icon: Map, enabled: true },
  { id: "event-radar", name: "Event Radar", description: "Local events and festivals", icon: CalendarDays, enabled: true },
  { id: "matchmaker", name: "Business Matchmaker", description: "AI service recommendations", icon: Handshake, enabled: true },
  { id: "review-summarizer", name: "Review Summarizer", description: "AI review aggregation", icon: MessageSquareText, enabled: true },
  { id: "safety-signals", name: "Safety Signals", description: "Crowdsourced safety alerts", icon: Shield, enabled: true },
  { id: "mood-energy", name: "Mood & Energy Engine", description: "Mood-aware itinerary adaptation", icon: Brain, enabled: true },
];

export default function AdminFeatures() {
  const [toggles, setToggles] = useState<Record<string, boolean>>(
    Object.fromEntries(features.map(f => [f.id, f.enabled]))
  );

  const handleToggle = (id: string) => {
    setToggles(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">Feature Toggles</h2>
        <p className="text-muted-foreground">Enable or disable platform features globally</p>
      </div>

      <div className="grid gap-3">
        {features.map((feature, i) => (
          <motion.div
            key={feature.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            className="bg-card border border-border rounded-xl p-4 flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <feature.icon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-medium">{feature.name}</p>
                <Badge variant={toggles[feature.id] ? "default" : "outline"} className="text-xs">
                  {toggles[feature.id] ? "Active" : "Disabled"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
            <Switch checked={toggles[feature.id]} onCheckedChange={() => handleToggle(feature.id)} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
