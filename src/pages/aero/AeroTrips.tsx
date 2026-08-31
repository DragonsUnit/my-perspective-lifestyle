import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar, Sparkles, Plane } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";

const phaseColor: Record<string, string> = {
  planning: "bg-accent/15 text-accent",
  booked: "bg-secondary/15 text-secondary",
  traveling: "bg-primary/15 text-primary",
  completed: "bg-muted text-muted-foreground",
};

const AeroTrips = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState<any[]>([]);
  const [tripState, setTripState] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("bookings").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setTrips(data ?? []));
    supabase.from("user_trip_state").select("*").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setTripState(data));
  }, [user]);

  return (
    <div className="px-4 pt-6 space-y-5">
      <Seo
        title="Your trips"
        description="Your Aero travel memories, upcoming trips and current trip phase in one timeline."
        path="/aero/trips"
        noindex
      />
      <div>
        <p className="text-xs text-muted-foreground">Memories &amp; history</p>
        <h1 className="font-display text-2xl">Your trips</h1>
      </div>

      {/* Current trip state card */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="p-4 bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 border-primary/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Current phase</span>
            <Badge className={phaseColor[tripState?.phase ?? "planning"]} variant="secondary">
              {tripState?.phase ?? "planning"}
            </Badge>
          </div>
          <p className="font-display text-lg flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            {tripState?.current_destination ?? "No active trip"}
          </p>
          {tripState?.trip_start_date && (
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> {tripState.trip_start_date} → {tripState.trip_end_date}
            </p>
          )}
        </Card>
      </motion.div>

      {/* History */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Past &amp; upcoming</h2>
        {trips.length === 0 ? (
          <Card className="p-6 text-center">
            <Plane className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground mb-3">No trips yet — let Aero plan your first one.</p>
            <Button asChild size="sm"><Link to="/aero">Chat with Aero</Link></Button>
          </Card>
        ) : (
          trips.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="p-3 flex gap-3 items-center">
                {t.destination_image && (
                  <img src={t.destination_image} alt={t.destination_name} className="w-14 h-14 rounded-xl object-cover" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{t.destination_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{t.travel_date} · ${t.total_price}</p>
                </div>
                <Badge variant="outline" className="text-[10px]">{t.status}</Badge>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      {/* Memory hint */}
      <Card className="p-4 bg-secondary/5 border-secondary/20">
        <div className="flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-secondary mt-0.5" />
          <div>
            <p className="text-sm font-semibold">Aero remembers</p>
            <p className="text-xs text-muted-foreground">Your preferences and past trips inform every suggestion.</p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AeroTrips;
