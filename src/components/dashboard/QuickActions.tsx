import { motion } from "framer-motion";
import { Search, Calendar, Gift, Sparkles, PenSquare } from "lucide-react";
import { Link } from "react-router-dom";

const actions = [
  {
    icon: PenSquare,
    label: "Create Post",
    description: "Share your travel story",
    href: "/community",
    gradient: "gradient-primary",
  },
  {
    icon: Search,
    label: "Search Trips",
    description: "Find your perfect destination",
    href: "/#destinations",
    gradient: "gradient-warm",
  },
  {
    icon: Calendar,
    label: "Plan Trip",
    description: "Create a custom itinerary",
    href: "/#destinations",
    gradient: "bg-accent",
  },
  {
    icon: Sparkles,
    label: "Deals",
    description: "Exclusive offers for you",
    href: "/",
    gradient: "bg-secondary",
  },
];

export const QuickActions = () => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {actions.map((action, index) => (
        <motion.div
          key={action.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
        >
          <Link
            to={action.href}
            className="group block p-4 rounded-xl bg-card border border-border hover:border-primary/30 hover:shadow-lg transition-all duration-300"
          >
            <div
              className={`w-10 h-10 rounded-xl ${action.gradient} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}
            >
              <action.icon className="w-5 h-5 text-primary-foreground" />
            </div>
            <h4 className="font-medium text-foreground text-sm mb-0.5">
              {action.label}
            </h4>
            <p className="text-xs text-muted-foreground">
              {action.description}
            </p>
          </Link>
        </motion.div>
      ))}
    </div>
  );
};
