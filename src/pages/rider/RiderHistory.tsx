import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, DollarSign, Clock, Loader2, Bike } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

export default function RiderHistory() {
  const { rider } = useOutletContext<any>();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("delivery_assignments")
        .select("*, food_orders(order_number, total), food_restaurants(name)")
        .eq("rider_id", rider.id)
        .in("status", ["delivered", "cancelled"])
        .order("created_at", { ascending: false })
        .limit(50);
      if (data) setAssignments(data);
      setLoading(false);
    };
    fetch();
  }, [rider.id]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-emerald-500" /></div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <Clock className="w-5 h-5 text-emerald-500" /> Delivery History
      </h2>

      {assignments.length === 0 ? (
        <Card className="p-8 text-center">
          <Bike className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No deliveries yet</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {assignments.map((a, i) => (
            <motion.div key={a.id} initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
              <Card>
                <CardContent className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {a.status === "delivered" ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <XCircle className="w-5 h-5 text-destructive" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold">#{a.food_orders?.order_number}</span>
                        <span className="text-xs text-muted-foreground">{a.food_restaurants?.name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(a.created_at).toLocaleDateString()} · {new Date(a.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {a.rider_earnings > 0 && (
                      <p className="font-bold text-emerald-500 text-sm">${a.rider_earnings.toFixed(2)}</p>
                    )}
                    {a.customer_rating && (
                      <p className="text-xs text-yellow-500">★ {a.customer_rating}/5</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
