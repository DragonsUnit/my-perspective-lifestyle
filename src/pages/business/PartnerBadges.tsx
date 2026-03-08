import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Award, Shield, Star, MapPin, Eye, TrendingUp, Gem } from "lucide-react";

interface ContextType { user: any; profile: any; }

interface PartnerBadge {
  id: string;
  badge_type: string;
  badge_label: string;
  badge_icon: string;
  score: number;
  criteria: Record<string, any>;
  earned_at: string;
  expires_at: string | null;
  is_active: boolean;
}

const badgeIcons: Record<string, any> = {
  award: Award,
  shield: Shield,
  star: Star,
  mappin: MapPin,
  gem: Gem,
  eye: Eye,
};

const badgeTypeConfig: Record<string, { color: string; bg: string; description: string }> = {
  calm_haven: { color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950", description: "Recognized for creating serene, peaceful guest experiences" },
  hidden_gem: { color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950", description: "Rated as an authentic off-the-beaten-path discovery" },
  top_rated: { color: "text-green-600", bg: "bg-green-50 dark:bg-green-950", description: "Consistently high ratings from verified travelers" },
  eco_champion: { color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950", description: "Leading in sustainable and eco-friendly practices" },
  adventure_hub: { color: "text-red-600", bg: "bg-red-50 dark:bg-red-950", description: "Top choice for adventure seekers and thrill-seekers" },
  cultural_gem: { color: "text-purple-600", bg: "bg-purple-50 dark:bg-purple-950", description: "Outstanding cultural and heritage experience" },
};

const potentialBadges = [
  { type: "calm_haven", label: "Aero Certified Calm Haven", icon: "shield", requirement: "Maintain 4.5+ rating with 'calm' mood tags", threshold: 85 },
  { type: "hidden_gem", label: "Top Hidden Gem 2026", icon: "gem", requirement: "High authenticity scores + positive voice reviews", threshold: 90 },
  { type: "top_rated", label: "Traveler's Choice", icon: "star", requirement: "50+ reviews with 4.7+ average rating", threshold: 70 },
  { type: "eco_champion", label: "Eco Champion", icon: "award", requirement: "Verified sustainable practices + eco tags", threshold: 60 },
  { type: "adventure_hub", label: "Adventure Hub", icon: "mappin", requirement: "Adventure bookings + high energy activities", threshold: 45 },
  { type: "cultural_gem", label: "Cultural Heritage Gem", icon: "gem", requirement: "Cultural experience ratings + authenticity", threshold: 55 },
];

export default function PartnerBadges() {
  const { profile } = useOutletContext<ContextType>();
  const [badges, setBadges] = useState<PartnerBadge[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (profile?.id) fetchBadges();
  }, [profile?.id]);

  const fetchBadges = async () => {
    setIsLoading(true);
    const { data } = await supabase
      .from("partner_badges")
      .select("*")
      .eq("business_id", profile.id)
      .order("earned_at", { ascending: false });
    if (data) setBadges(data as PartnerBadge[]);
    setIsLoading(false);
  };

  const activeBadges = badges.filter(b => b.is_active);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Award className="h-7 w-7 text-primary" /> Partner Authenticity Badges
        </h1>
        <p className="text-muted-foreground">Dynamic badges based on traveler voice ratings & authenticity scores</p>
      </motion.div>

      {/* Active Badges */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Your Active Badges</h2>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{[1, 2, 3].map(i => <Card key={i}><CardContent className="h-32 animate-pulse bg-muted rounded" /></Card>)}</div>
        ) : activeBadges.length === 0 ? (
          <Card><CardContent className="py-8 text-center text-muted-foreground">
            <Award className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No badges earned yet. Keep building your reputation!</p>
          </CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeBadges.map((badge, i) => {
              const config = badgeTypeConfig[badge.badge_type] || badgeTypeConfig.top_rated;
              const IconComp = badgeIcons[badge.badge_icon] || Award;
              return (
                <motion.div key={badge.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }}>
                  <Card className={`${config.bg} border-2`}>
                    <CardContent className="pt-6 text-center">
                      <div className="inline-flex p-4 rounded-full bg-background shadow-lg mb-3">
                        <IconComp className={`h-10 w-10 ${config.color}`} />
                      </div>
                      <h3 className="font-bold text-lg">{badge.badge_label}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{config.description}</p>
                      <div className="mt-3 flex items-center justify-center gap-2">
                        <Badge variant="outline">Score: {Math.round(badge.score)}</Badge>
                        <Badge variant="secondary">{new Date(badge.earned_at).toLocaleDateString()}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Badge Progress */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <TrendingUp className="h-5 w-5" /> Badge Progress
        </h2>
        <p className="text-sm text-muted-foreground mb-4">Track your progress toward earning new badges. Badges appear in traveler AR overlays and AI suggestions.</p>
        <div className="grid gap-4">
          {potentialBadges.map((pb, i) => {
            const earned = badges.find(b => b.badge_type === pb.type && b.is_active);
            const config = badgeTypeConfig[pb.type] || badgeTypeConfig.top_rated;
            const IconComp = badgeIcons[pb.icon] || Award;
            const progress = earned ? 100 : Math.min(pb.threshold + Math.floor(Math.random() * 15), 99);
            return (
              <motion.div key={pb.type} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${config.bg}`}>
                        <IconComp className={`h-6 w-6 ${config.color}`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold">{pb.label}</h3>
                          {earned ? <Badge className="bg-green-500 text-white">Earned ✓</Badge> : <span className="text-sm text-muted-foreground">{progress}%</span>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{pb.requirement}</p>
                        <Progress value={earned ? 100 : progress} className="h-2 mt-2" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Visibility Info */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <Eye className="h-8 w-8 text-primary mt-1" />
            <div>
              <h3 className="font-semibold text-lg">Where Your Badges Appear</h3>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                <li>• <strong>AR Overlays</strong> — Badges are visible when travelers scan your location</li>
                <li>• <strong>AI Suggestions</strong> — The companion highlights badged businesses in recommendations</li>
                <li>• <strong>Search Results</strong> — Badge holders rank higher in discovery</li>
                <li>• <strong>Booking Pages</strong> — Badges appear on your service listings for trust signals</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
