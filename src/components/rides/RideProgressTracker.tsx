import { motion } from "framer-motion";
import { Check, Car, MapPin, Navigation, Flag } from "lucide-react";
import { cn } from "@/lib/utils";

interface RideProgressTrackerProps {
  status: string;
}

const STEPS = [
  { key: "confirmed", label: "Confirmed", icon: Check },
  { key: "driver_assigned", label: "Driver Assigned", icon: Car },
  { key: "en_route_pickup", label: "On the Way", icon: Navigation },
  { key: "arrived_pickup", label: "Arrived", icon: MapPin },
  { key: "in_progress", label: "In Ride", icon: Car },
  { key: "completed", label: "Completed", icon: Flag },
];

const STATUS_ORDER = ["confirmed", "driver_assigned", "en_route_pickup", "arrived_pickup", "in_progress", "completed"];

const RideProgressTracker = ({ status }: RideProgressTrackerProps) => {
  const currentIndex = STATUS_ORDER.indexOf(status);

  return (
    <div className="flex items-center gap-1 w-full px-1">
      {STEPS.map((step, i) => {
        const isActive = i === currentIndex;
        const isDone = i < currentIndex;
        const Icon = step.icon;

        return (
          <div key={step.key} className="flex items-center flex-1">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.1, type: "spring", stiffness: 300 }}
              className="flex flex-col items-center gap-1"
            >
              <motion.div
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-[10px] relative",
                  isDone && "bg-primary text-primary-foreground",
                  isActive && "bg-primary/20 border-2 border-primary text-primary",
                  !isDone && !isActive && "bg-muted/60 text-muted-foreground border border-border/50"
                )}
                animate={isActive ? {
                  boxShadow: [
                    "0 0 0 0 hsl(var(--primary) / 0.4)",
                    "0 0 0 8px hsl(var(--primary) / 0)",
                  ],
                } : {}}
                transition={isActive ? { repeat: Infinity, duration: 1.5 } : {}}
              >
                <Icon className="w-3 h-3" />
              </motion.div>
              <span className={cn(
                "text-[8px] font-medium text-center leading-tight whitespace-nowrap",
                isActive ? "text-primary" : isDone ? "text-foreground" : "text-muted-foreground"
              )}>
                {step.label}
              </span>
            </motion.div>
            {i < STEPS.length - 1 && (
              <div className="flex-1 h-0.5 mx-0.5 rounded-full overflow-hidden bg-muted/40 relative">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-primary rounded-full"
                  initial={{ width: "0%" }}
                  animate={{ width: isDone ? "100%" : isActive ? "50%" : "0%" }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default RideProgressTracker;
