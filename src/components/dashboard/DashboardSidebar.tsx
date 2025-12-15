import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Plane,
  Calendar,
  Heart,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User,
  Bell,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardSidebarProps {
  onSignOut: () => void;
  userEmail?: string;
}

const menuItems = [
  { icon: LayoutDashboard, label: "Overview", path: "/dashboard", section: "main" },
  { icon: Plane, label: "My Trips", path: "/dashboard/trips", section: "main" },
  { icon: Calendar, label: "Upcoming", path: "/dashboard/upcoming", section: "main" },
  { icon: Heart, label: "Wishlist", path: "/dashboard/wishlist", section: "main" },
  { icon: Bell, label: "Notifications", path: "/dashboard/notifications", section: "account" },
  { icon: User, label: "Profile", path: "/dashboard/profile", section: "account" },
  { icon: CreditCard, label: "Payments", path: "/dashboard/payments", section: "account" },
  { icon: Settings, label: "Settings", path: "/dashboard/settings", section: "account" },
];

export const DashboardSidebar = ({ onSignOut, userEmail }: DashboardSidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const mainItems = menuItems.filter((item) => item.section === "main");
  const accountItems = menuItems.filter((item) => item.section === "account");

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="h-screen sticky top-0 bg-card border-r border-border flex flex-col"
    >
      {/* Logo */}
      <div className="p-4 border-b border-border">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-glow shrink-0">
            <Plane className="w-5 h-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-display font-bold text-xl text-foreground"
            >
              Wanderlust
            </motion.span>
          )}
        </Link>
      </div>

      {/* User Info */}
      {!collapsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-4 border-b border-border"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-foreground truncate">
                {userEmail || "Traveler"}
              </p>
              <p className="text-xs text-muted-foreground">Premium Member</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-6">
        {/* Main Section */}
        <div>
          {!collapsed && (
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-3 mb-2">
              Travel
            </p>
          )}
          <ul className="space-y-1">
            {mainItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                    isActive(item.path)
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  {!collapsed && (
                    <span className="text-sm font-medium">{item.label}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Account Section */}
        <div>
          {!collapsed && (
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-3 mb-2">
              Account
            </p>
          )}
          <ul className="space-y-1">
            {accountItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                    isActive(item.path)
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  {!collapsed && (
                    <span className="text-sm font-medium">{item.label}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Bottom Section */}
      <div className="p-3 border-t border-border space-y-1">
        <button
          onClick={() => {}}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl w-full transition-all duration-200",
            "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <HelpCircle className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Help & Support</span>}
        </button>
        <button
          onClick={onSignOut}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl w-full transition-all duration-200",
            "text-destructive hover:bg-destructive/10"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
        </button>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shadow-sm"
      >
        {collapsed ? (
          <ChevronRight className="w-4 h-4" />
        ) : (
          <ChevronLeft className="w-4 h-4" />
        )}
      </button>
    </motion.aside>
  );
};
