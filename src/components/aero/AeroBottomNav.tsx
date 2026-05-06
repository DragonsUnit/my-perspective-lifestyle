import { NavLink } from "react-router-dom";
import { Home, BedDouble, Car, UtensilsCrossed, Map } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/aero", label: "Home", icon: Home, end: true },
  { to: "/aero/stay", label: "Stay", icon: BedDouble },
  { to: "/aero/move", label: "Move", icon: Car },
  { to: "/aero/eat", label: "Eat", icon: UtensilsCrossed },
  { to: "/aero/trips", label: "Trips", icon: Map },
];

export const AeroBottomNav = () => {
  return (
    <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md">
      <div className="rounded-2xl bg-card/85 backdrop-blur-xl border border-border/60 shadow-[0_8px_30px_rgba(0,0,0,0.12)] px-2 py-2 flex items-center justify-between">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className="flex-1 relative"
            >
              {({ isActive }) => (
                <motion.div
                  whileTap={{ scale: 0.92 }}
                  className={cn(
                    "flex flex-col items-center gap-0.5 py-1.5 rounded-xl transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="aero-tab-indicator"
                      className="absolute inset-0 rounded-xl bg-primary/10"
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}
                  <Icon className="w-5 h-5 relative z-10" />
                  <span className="text-[10px] font-medium relative z-10">{t.label}</span>
                </motion.div>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
