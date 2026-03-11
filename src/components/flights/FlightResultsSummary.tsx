import { motion } from "framer-motion";
import { TrendingUp, Clock, DollarSign, Leaf } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface FlightResultsSummaryProps {
  summary: string;
  tradeOffSummary: string;
  flightCount: number;
  cheapestPrice?: number;
  fastestDuration?: string;
}

export default function FlightResultsSummary({ summary, tradeOffSummary, flightCount, cheapestPrice, fastestDuration }: FlightResultsSummaryProps) {
  const stats = [
    { icon: TrendingUp, label: "Options", value: `${flightCount} flights`, color: "text-primary" },
    ...(cheapestPrice ? [{ icon: DollarSign, label: "From", value: `$${cheapestPrice}`, color: "text-green-500" }] : []),
    ...(fastestDuration ? [{ icon: Clock, label: "Fastest", value: fastestDuration, color: "text-blue-500" }] : []),
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-4">
      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 + i * 0.1, type: "spring" }}
          >
            <Card className="border-border/50">
              <CardContent className="p-3 flex items-center gap-3">
                <div className={`p-2 rounded-lg bg-muted/50 ${stat.color}`}>
                  <stat.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <p className="font-bold text-sm">{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* AI Summary */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
          <CardContent className="p-4">
            <p className="text-sm font-semibold text-primary mb-1 flex items-center gap-2">
              <motion.span animate={{ rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 3 }}>✈️</motion.span>
              AI Route Analysis
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">{summary}</p>
            <p className="text-sm text-foreground mt-2 leading-relaxed">{tradeOffSummary}</p>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
