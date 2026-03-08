import { useState, useEffect } from "react";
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
  ShoppingBag,
  Hotel,
  UtensilsCrossed,
  Car,
  Sparkles,
  MessageSquare,
  Languages,
  HeartPulse,
  Brain,
  AlertTriangle,
  Map,
  CalendarDays,
  Handshake,
  MessageSquareText,
  Shield,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { WeatherWidget } from "./WeatherWidget";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

interface DashboardSidebarProps {
  onSignOut: () => void;
  userEmail?: string;
}

const menuItems = [
  { icon: LayoutDashboard, label: "Overview", path: "/dashboard", section: "main", hasBadge: false },
  { icon: Sparkles, label: "AI Trip Planner", path: "/dashboard/ai-planner", section: "main", hasBadge: false, isNew: true },
  { icon: Plane, label: "My Trips", path: "/dashboard/trips", section: "main", hasBadge: false },
  { icon: Calendar, label: "Upcoming", path: "/dashboard/upcoming", section: "main", hasBadge: true },
  { icon: Heart, label: "Wishlist", path: "/dashboard/wishlist", section: "main", hasBadge: false },
  { icon: MessageSquare, label: "Messages", path: "/dashboard/messages", section: "main", hasBadge: true },
  { icon: Languages, label: "AI Translator", path: "/dashboard/translator", section: "main", hasBadge: false, isNew: true },
  { icon: UtensilsCrossed, label: "Food Companion", path: "/dashboard/food", section: "main", hasBadge: false, isNew: true },
  { icon: HeartPulse, label: "Health Advisor", path: "/dashboard/health", section: "main", hasBadge: false, isNew: true },
  { icon: Brain, label: "Sentiment AI", path: "/dashboard/sentiment", section: "main", hasBadge: false, isNew: true },
  { icon: AlertTriangle, label: "Disruption Alerts", path: "/dashboard/disruptions", section: "main", hasBadge: false, isNew: true },
  { icon: Map, label: "Travel Map", path: "/dashboard/map", section: "main", hasBadge: false, isNew: true },
  { icon: CalendarDays, label: "Event Radar", path: "/dashboard/events", section: "main", hasBadge: false, isNew: true },
  { icon: Handshake, label: "Business Match", path: "/dashboard/matchmaker", section: "main", hasBadge: false, isNew: true },
  { icon: MessageSquareText, label: "Review AI", path: "/dashboard/reviews", section: "main", hasBadge: false, isNew: true },
  { icon: Shield, label: "Safety Signals", path: "/dashboard/safety", section: "main", hasBadge: false, isNew: true },
  { icon: Brain, label: "Mood & Energy", path: "/dashboard/mood-energy", section: "main", hasBadge: false, isNew: true },
  { icon: Bell, label: "Companion Alerts", path: "/dashboard/companion-alerts", section: "main", hasBadge: false, isNew: true },
  { icon: BookOpen, label: "Memory Keeper", path: "/dashboard/memories", section: "main", hasBadge: false, isNew: true },
];

const serviceItems = [
  { icon: Hotel, label: "Hotels", path: "/dashboard/hotels", color: "from-blue-500 to-blue-600" },
  { icon: UtensilsCrossed, label: "Food & Dining", path: "/dashboard/food", color: "from-orange-500 to-red-500" },
  { icon: Car, label: "Rides", path: "/dashboard/rides", color: "from-green-500 to-emerald-600" },
  { icon: ShoppingBag, label: "E-commerce", path: "/dashboard/shop", color: "from-purple-500 to-pink-500" },
];

const accountItems = [
  { icon: Bell, label: "Notifications", path: "/dashboard/notifications" },
  { icon: User, label: "Profile", path: "/dashboard/profile" },
  { icon: CreditCard, label: "Payments", path: "/dashboard/payments" },
  { icon: Settings, label: "Settings", path: "/dashboard/settings" },
];

export const DashboardSidebar = ({ onSignOut, userEmail }: DashboardSidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(2);
  const [pendingBookings, setPendingBookings] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string | null>(null);
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.id) return;
      const { data } = await supabase
        .from("profiles")
        .select("avatar_url, full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        setAvatarUrl(data.avatar_url);
        setFullName(data.full_name);
      }
    };
    fetchProfile();
  }, [user?.id]);

  useEffect(() => {
    const fetchPendingBookings = async () => {
      if (!user?.id) return;
      
      const { count } = await supabase
        .from("bookings")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "pending");
      
      setPendingBookings(count || 0);
    };

    const fetchUnreadMessages = async () => {
      if (!user?.id) return;
      
      const { count } = await supabase
        .from("business_messages")
        .select("*", { count: "exact", head: true })
        .eq("customer_id", user.id)
        .eq("sender_type", "business")
        .eq("is_read", false);
      
      setUnreadMessages(count || 0);
    };

    fetchPendingBookings();
    fetchUnreadMessages();

    // Real-time subscription for new messages
    const channel = supabase
      .channel("sidebar_messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "business_messages",
          filter: `customer_id=eq.${user?.id}`
        },
        () => {
          fetchUnreadMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard";
    }
    return location.pathname.startsWith(path);
  };

  const getBadgeCount = (path: string) => {
    if (path === "/dashboard/notifications") return unreadNotifications;
    if (path === "/dashboard/upcoming") return pendingBookings;
    if (path === "/dashboard/messages") return unreadMessages;
    return 0;
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="h-screen sticky top-0 bg-gradient-to-b from-card via-card to-card/95 border-r border-border flex flex-col shadow-xl"
    >
      {/* Logo */}
      <div className="p-4 border-b border-border/50">
        <Link to="/" className="flex items-center gap-3">
          <img src={import.meta.env.VITE_PUBLIC_URL ? `${import.meta.env.VITE_PUBLIC_URL}/assets/logo.png` : '/assets/logo.png'} alt="Aero" className="w-10 h-10 shrink-0" />
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="font-display font-bold text-xl bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent"
            >
              Aero
            </motion.span>
          )}
        </Link>
      </div>

      {/* User Info */}
      {!collapsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-4 border-b border-border/50"
        >
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
            <Avatar className="w-11 h-11 shadow-lg shadow-primary/20">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={fullName || "User"} />}
              <AvatarFallback className="bg-gradient-to-br from-primary to-primary/60 text-primary-foreground font-semibold">
                {fullName ? fullName.charAt(0).toUpperCase() : (userEmail ? userEmail.charAt(0).toUpperCase() : "U")}
              </AvatarFallback>
            </Avatar>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-foreground truncate">
                {fullName || userEmail || "Traveler"}
              </p>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <p className="text-xs text-muted-foreground">Premium Member</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {/* Main Section */}
        <div>
          {!collapsed && (
            <p className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest px-3 mb-2">
              Travel
            </p>
          )}
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const badgeCount = item.hasBadge ? getBadgeCount(item.path) : 0;
              const isNewItem = 'isNew' in item && item.isNew;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={cn(
                      "group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 relative",
                      item.path === "/dashboard/ai-planner" && !isActive(item.path)
                        ? "bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-400 hover:from-violet-500/20 hover:to-purple-500/20"
                        : isActive(item.path)
                        ? "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg shadow-primary/30"
                        : "text-muted-foreground hover:bg-muted/80 hover:text-foreground hover:translate-x-1"
                    )}
                  >
                    <div className="relative">
                      <item.icon className={cn(
                        "w-5 h-5 shrink-0 transition-transform duration-300",
                        !isActive(item.path) && "group-hover:scale-110",
                        item.path === "/dashboard/ai-planner" && !isActive(item.path) && "text-violet-500"
                      )} />
                      {badgeCount > 0 && collapsed && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center shadow-md">
                          {badgeCount > 9 ? "9+" : badgeCount}
                        </span>
                      )}
                    </div>
                    {!collapsed && (
                      <span className="text-sm font-medium flex-1">{item.label}</span>
                    )}
                    {!collapsed && isNewItem && !isActive(item.path) && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-gradient-to-r from-violet-500 to-purple-500 text-white shadow-sm">
                        NEW
                      </span>
                    )}
                    {!collapsed && badgeCount > 0 && (
                      <span className={cn(
                        "min-w-[22px] h-[22px] rounded-full text-[11px] font-bold flex items-center justify-center shadow-sm",
                        isActive(item.path)
                          ? "bg-white/20 text-primary-foreground"
                          : "bg-destructive text-destructive-foreground"
                      )}>
                        {badgeCount > 9 ? "9+" : badgeCount}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Services Section */}
        <div>
          {!collapsed && (
            <p className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest px-3 mb-2">
              Services
            </p>
          )}
          <ul className="space-y-1.5">
            {serviceItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    "group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300",
                    isActive(item.path)
                      ? `bg-gradient-to-r ${item.color} text-white shadow-lg`
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground hover:translate-x-1"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300",
                    isActive(item.path)
                      ? "bg-white/20"
                      : `bg-gradient-to-br ${item.color} shadow-md group-hover:scale-110 group-hover:shadow-lg`
                  )}>
                    <item.icon className={cn(
                      "w-4 h-4",
                      isActive(item.path) ? "text-white" : "text-white"
                    )} />
                  </div>
                  {!collapsed && (
                    <span className="text-sm font-medium">{item.label}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Weather Widget */}
        <WeatherWidget collapsed={collapsed} />

        {/* Account Section */}
        <div>
          {!collapsed && (
            <p className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest px-3 mb-2">
              Account
            </p>
          )}
          <ul className="space-y-1">
            {accountItems.map((item) => {
              const badgeCount = getBadgeCount(item.path);
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={cn(
                      "group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 relative",
                      isActive(item.path)
                        ? "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg shadow-primary/30"
                        : "text-muted-foreground hover:bg-muted/80 hover:text-foreground hover:translate-x-1"
                    )}
                  >
                    <div className="relative">
                      <item.icon className={cn(
                        "w-5 h-5 shrink-0 transition-transform duration-300",
                        !isActive(item.path) && "group-hover:scale-110"
                      )} />
                      {badgeCount > 0 && collapsed && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center shadow-md">
                          {badgeCount > 9 ? "9+" : badgeCount}
                        </span>
                      )}
                    </div>
                    {!collapsed && (
                      <span className="text-sm font-medium flex-1">{item.label}</span>
                    )}
                    {!collapsed && badgeCount > 0 && (
                      <span className={cn(
                        "min-w-[22px] h-[22px] rounded-full text-[11px] font-bold flex items-center justify-center shadow-sm",
                        isActive(item.path)
                          ? "bg-white/20 text-primary-foreground"
                          : "bg-destructive text-destructive-foreground"
                      )}>
                        {badgeCount > 9 ? "9+" : badgeCount}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Bottom Section */}
      <div className="p-3 border-t border-border/50 space-y-1 bg-gradient-to-t from-muted/30 to-transparent">
        <button
          onClick={() => {}}
          className={cn(
            "group flex items-center gap-3 px-3 py-2.5 rounded-xl w-full transition-all duration-300",
            "text-muted-foreground hover:bg-muted/80 hover:text-foreground hover:translate-x-1"
          )}
        >
          <HelpCircle className="w-5 h-5 shrink-0 group-hover:scale-110 transition-transform" />
          {!collapsed && <span className="text-sm font-medium">Help & Support</span>}
        </button>
        <button
          onClick={onSignOut}
          className={cn(
            "group flex items-center gap-3 px-3 py-2.5 rounded-xl w-full transition-all duration-300",
            "text-destructive hover:bg-destructive/10 hover:translate-x-1"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0 group-hover:scale-110 transition-transform" />
          {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
        </button>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-7 h-7 rounded-full bg-gradient-to-br from-card to-muted border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:scale-110 transition-all shadow-lg"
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
