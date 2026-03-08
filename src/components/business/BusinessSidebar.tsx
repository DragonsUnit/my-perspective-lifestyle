import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { 
  LayoutDashboard, 
  Package, 
  Calendar, 
  MessageSquare, 
  Star, 
  DollarSign,
  BarChart3, 
  Settings, 
  LogOut,
  Sparkles,
  Bell,
  Megaphone,
  Camera,
  ChevronLeft,
  Building2,
  Shield,
  TrendingUp,
  Brain,
  Zap,
  Award,
  Video,
  Heart,
  Activity,
  UtensilsCrossed,
  Bike,
  MessageSquare as MessageSquareHeart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface BusinessProfile {
  id: string;
  business_name: string;
  business_type: string;
  verification_status: string;
  logo_url: string | null;
  total_revenue: number;
  total_bookings: number;
  average_rating: number;
}

interface BusinessSidebarProps {
  profile: BusinessProfile | null;
  onSignOut: () => void;
  currentPath: string;
}

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/business", exact: true },
  { icon: Package, label: "My Services", path: "/business/services" },
  { icon: Calendar, label: "Bookings", path: "/business/bookings", badge: "Live" },
  { icon: Sparkles, label: "AI Pricing", path: "/business/ai-pricing", badge: "NEW" },
  { icon: TrendingUp, label: "Availability", path: "/business/availability" },
  { icon: MessageSquare, label: "Messages", path: "/business/messages" },
  { icon: Star, label: "Reviews", path: "/business/reviews" },
  { icon: DollarSign, label: "Revenue", path: "/business/revenue" },
  { icon: BarChart3, label: "Analytics", path: "/business/analytics" },
  { icon: Megaphone, label: "Promotions", path: "/business/promotions" },
  { icon: Camera, label: "Media Studio", path: "/business/media-studio", badge: "AI" },
  { icon: Brain, label: "Guest Mood", path: "/business/guest-mood", badge: "NEW" },
  { icon: Zap, label: "Micro-Packages", path: "/business/micro-packages", badge: "NEW" },
  { icon: Award, label: "Badges", path: "/business/badges" },
  { icon: Video, label: "Co-Create", path: "/business/content-collab" },
  { icon: Heart, label: "Ritual Builder", path: "/business/ritual-builder", badge: "NEW" },
  { icon: Activity, label: "Emotion Pulse", path: "/business/emotion-pulse", badge: "NEW" },
  { icon: MessageSquareHeart, label: "Thank-You Loop", path: "/business/voice-thanks", badge: "NEW" },
  // Food Platform
  { icon: UtensilsCrossed, label: "Food Menu", path: "/business/food-menu", badge: "NEW" },
  { icon: Calendar, label: "Food Orders", path: "/business/food-orders", badge: "Live" },
  { icon: BarChart3, label: "Food Insights", path: "/business/food-insights", badge: "NEW" },
  { icon: Bike, label: "Deliveries", path: "/business/deliveries", badge: "Live" },
  { icon: Bell, label: "Notifications", path: "/business/notifications" },
];

const settingsItems = [
  { icon: Building2, label: "Business Profile", path: "/business/profile" },
  { icon: Shield, label: "Verification", path: "/business/verification" },
  { icon: Settings, label: "Settings", path: "/business/settings" },
];

const getVerificationColor = (status: string) => {
  switch (status) {
    case "verified": return "bg-green-500";
    case "premium": return "bg-purple-500";
    case "basic": return "bg-blue-500";
    default: return "bg-yellow-500";
  }
};

export function BusinessSidebar({ profile, onSignOut, currentPath }: BusinessSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (profile?.id) {
      fetchUnreadCount();
      subscribeToUnreadMessages();
    }
  }, [profile?.id]);

  const fetchUnreadCount = async () => {
    try {
      const { data, error } = await supabase
        .from("business_messages")
        .select("id")
        .eq("business_id", profile.id)
        .eq("sender_type", "customer")
        .eq("is_read", false);

      if (!error && data) {
        setUnreadMessages(data.length);
      }
    } catch (err) {
      console.error("Error fetching unread count:", err);
    }
  };

  const subscribeToUnreadMessages = () => {
    const channel = supabase
      .channel("sidebar_messages")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "business_messages",
          filter: `business_id=eq.${profile.id}`
        },
        () => {
          // Refresh unread count on any message change
          fetchUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const isActive = (path: string, exact?: boolean) => {
    if (exact) return currentPath === path;
    return currentPath.startsWith(path);
  };

  // Get dynamic badge for menu items (e.g., unread messages count)
  const getDynamicBadge = (path: string) => {
    if (path === "/business/messages" && unreadMessages > 0) {
      return unreadMessages.toString();
    }
    return null;
  };

  return (
    <aside className={cn(
      "relative flex flex-col border-r border-border bg-card transition-all duration-300",
      collapsed ? "w-20" : "w-72"
    )}>
      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-6 z-50 flex h-6 w-6 items-center justify-center rounded-full border bg-background shadow-md hover:bg-muted transition-colors"
      >
        <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
      </button>

      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
          <Avatar className="h-10 w-10">
            <AvatarImage src={profile?.logo_url || undefined} />
            <AvatarFallback className="gradient-primary text-primary-foreground">
              {profile?.business_name?.charAt(0) || "B"}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{profile?.business_name}</p>
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-full", getVerificationColor(profile?.verification_status || "pending"))} />
                <span className="text-xs text-muted-foreground capitalize">
                  {profile?.verification_status}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {menuItems.map((item) => {
          const active = isActive(item.path, item.exact);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                active 
                  ? "bg-primary text-primary-foreground shadow-md" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-2"
              )}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1">{item.label}</span>
                  {getDynamicBadge(item.path) ? (
                    <Badge className="bg-primary text-primary-foreground text-xs">
                      {getDynamicBadge(item.path)}
                    </Badge>
                  ) : item.badge && (
                    <Badge variant={item.badge === "Live" ? "default" : "secondary"} className="text-xs">
                      {item.badge}
                    </Badge>
                  )}
                </>
              )}
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-border">
          {!collapsed && (
            <p className="px-3 mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Settings
            </p>
          )}
          {settingsItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                  active 
                    ? "bg-primary text-primary-foreground shadow-md" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  collapsed && "justify-center px-2"
                )}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Quick Stats (collapsed: hidden) */}
      {!collapsed && profile && (
        <div className="p-4 border-t border-border">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground">Revenue</p>
              <p className="font-semibold">${(profile.total_revenue || 0).toLocaleString()}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground">Bookings</p>
              <p className="font-semibold">{profile.total_bookings || 0}</p>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out */}
      <div className="p-4 border-t border-border">
        <Button
          variant="ghost"
          onClick={onSignOut}
          className={cn(
            "w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10",
            collapsed && "justify-center px-2"
          )}
        >
          <LogOut className="h-5 w-5" />
          {!collapsed && <span className="ml-3">Sign Out</span>}
        </Button>
      </div>
    </aside>
  );
}
