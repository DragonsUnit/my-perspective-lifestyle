import { NavLink, Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Hotel, UtensilsCrossed, Car, LayoutDashboard, Compass, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard, match: (p: string) => p === "/dashboard" },
  { to: "/hotels", label: "Hotels", icon: Hotel, match: (p: string) => p.startsWith("/hotels") },
  { to: "/food", label: "Food", icon: UtensilsCrossed, match: (p: string) => p.startsWith("/food") },
  { to: "/rides", label: "Rides", icon: Car, match: (p: string) => p.startsWith("/rides") },
  { to: "/wanderfeed", label: "Feed", icon: Compass, match: (p: string) => p.startsWith("/wanderfeed") },
];

const HIDDEN_PREFIXES = ["/auth", "/reset-password", "/business", "/admin", "/rider"];

export const ServicesDock = () => {
  const { pathname } = useLocation();
  const hidden = HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.nav
          aria-label="Quick services"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="fixed left-1/2 -translate-x-1/2 z-50 pointer-events-auto w-[min(100%-1rem,640px)] px-2"
          style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center gap-1 p-1.5 sm:p-2 rounded-full border border-border/60 bg-background/80 backdrop-blur-xl shadow-2xl shadow-primary/10 overflow-x-auto no-scrollbar">
            {items.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "relative flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-medium transition-colors shrink-0",
                    active
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="services-dock-active"
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-primary to-accent shadow-glow"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <Icon className="w-4 h-4 relative z-10 shrink-0" />
                  <span className="relative z-10 hidden xs:inline sm:inline">{item.label}</span>
                </NavLink>
              );
            })}
            <Link
              to="/rides/book"
              aria-label="Book a ride"
              className="relative shrink-0 ml-0.5 sm:ml-1 flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-semibold text-primary-foreground bg-gradient-to-r from-secondary to-accent shadow-glow hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Book</span>
            </Link>
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
};

export default ServicesDock;
