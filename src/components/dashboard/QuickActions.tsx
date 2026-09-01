import { Search, Calendar, Sparkles, PenSquare } from "lucide-react";
import { Link } from "react-router-dom";

const actions = [
  { icon: PenSquare, label: "Create Post", href: "/community" },
  { icon: Search, label: "Search Trips", href: "/#destinations" },
  { icon: Calendar, label: "Plan Trip", href: "/#destinations" },
  { icon: Sparkles, label: "Deals", href: "/" },
];

export const QuickActions = () => {
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Link
          key={action.label}
          to={action.href}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          <action.icon className="h-4 w-4 text-muted-foreground" />
          {action.label}
        </Link>
      ))}
    </div>
  );
};
