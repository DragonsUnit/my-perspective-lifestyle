import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: { value: number; positive: boolean };
  variant?: "default" | "primary" | "secondary";
}

export const StatsCard = ({ label, value, icon: Icon, trend, variant = "default" }: StatsCardProps) => {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      className={cn(
        "rounded-2xl p-5 transition-all duration-300",
        variant === "primary" && "gradient-primary text-primary-foreground shadow-glow",
        variant === "secondary" && "gradient-warm text-secondary-foreground shadow-glow-secondary",
        variant === "default" && "bg-card border border-border hover:shadow-elevated"
      )}
    >
      <div className="flex items-center justify-between mb-4">
        <div
          className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center",
            variant === "default" && "bg-primary/10",
            variant !== "default" && "bg-background/20"
          )}
        >
          <Icon
            className={cn(
              "w-6 h-6",
              variant === "default" && "text-primary",
              variant !== "default" && "text-inherit"
            )}
          />
        </div>
        {trend && (
          <span
            className={cn(
              "text-xs font-medium px-2 py-1 rounded-full",
              trend.positive
                ? "bg-green-500/10 text-green-500"
                : "bg-red-500/10 text-red-500"
            )}
          >
            {trend.positive ? "+" : "-"}{Math.abs(trend.value)}%
          </span>
        )}
      </div>
      <p className={cn(
        "font-display font-bold text-3xl",
        variant === "default" && "text-foreground"
      )}>
        {value}
      </p>
      <p className={cn(
        "text-sm mt-1",
        variant === "default" && "text-muted-foreground",
        variant !== "default" && "opacity-80"
      )}>
        {label}
      </p>
    </motion.div>
  );
};
