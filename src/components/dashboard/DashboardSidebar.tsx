import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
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
  ChevronDown,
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
  Zap,
  Menu,
  X,
  Music,
  DollarSign,
  FileText,
  Share2,
  Luggage,
  Terminal,
  Navigation,
  Wifi,
  Camera,
  Gift,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SecureAvatarPrimitiveImage as AvatarImage } from "@/components/SecureAvatarImage";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

interface DashboardSidebarProps {
  onSignOut: () => void;
  userEmail?: string;
}

interface MenuItem {
  icon: LucideIcon;
  label: string;
  path: string;
  hasBadge?: boolean;
  isNew?: boolean;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
  defaultOpen?: boolean;
}

const menuGroups: MenuGroup[] = [
  {
    title: "Dashboard",
    defaultOpen: true,
    items: [
      { icon: LayoutDashboard, label: "Overview", path: "/dashboard" },
      { icon: Camera, label: "Wanderfeed", path: "/wanderfeed", isNew: true },
      { icon: Gift, label: "Rewards", path: "/dashboard/rewards", isNew: true },
      { icon: Terminal, label: "Command Center", path: "/dashboard/command-center", isNew: true },
      { icon: Sparkles, label: "AI Trip Planner", path: "/dashboard/ai-planner", isNew: true },
      { icon: Plane, label: "My Trips", path: "/dashboard/trips" },
      { icon: Navigation, label: "Flight Tracker", path: "/dashboard/flight-tracker", isNew: true },
      { icon: Calendar, label: "Upcoming", path: "/dashboard/upcoming", hasBadge: true },
      { icon: Heart, label: "Wishlist", path: "/dashboard/wishlist" },
      { icon: MessageSquare, label: "Messages", path: "/dashboard/messages", hasBadge: true },
    ],
  },
  {
    title: "AI Features",
    defaultOpen: false,
    items: [
      { icon: Languages, label: "Translator", path: "/dashboard/translator", isNew: true },
      { icon: UtensilsCrossed, label: "Food Companion", path: "/dashboard/food", isNew: true },
      { icon: HeartPulse, label: "Health Advisor", path: "/dashboard/health", isNew: true },
      { icon: Brain, label: "Sentiment AI", path: "/dashboard/sentiment", isNew: true },
      { icon: MessageSquareText, label: "Review AI", path: "/dashboard/reviews", isNew: true },
      { icon: Handshake, label: "Business Match", path: "/dashboard/matchmaker", isNew: true },
    ],
  },
  {
    title: "Safety & Alerts",
    defaultOpen: false,
    items: [
      { icon: AlertTriangle, label: "Disruption Alerts", path: "/dashboard/disruptions", isNew: true },
      { icon: Shield, label: "Safety Signals", path: "/dashboard/safety", isNew: true },
      { icon: Zap, label: "Companion Alerts", path: "/dashboard/companion-alerts", isNew: true },
      { icon: Brain, label: "Mood & Energy", path: "/dashboard/mood-energy", isNew: true },
    ],
  },
  {
    title: "Explore",
    defaultOpen: false,
    items: [
      { icon: Map, label: "Travel Map", path: "/dashboard/map", isNew: true },
      { icon: CalendarDays, label: "Event Radar", path: "/dashboard/events", isNew: true },
      { icon: BookOpen, label: "Memory Keeper", path: "/dashboard/memories", isNew: true },
      { icon: Sparkles, label: "AR Experience", path: "/dashboard/ar", isNew: true },
      { icon: Music, label: "Soundscapes", path: "/dashboard/soundscapes", isNew: true },
    ],
  },
  {
    title: "Travel Tools",
    defaultOpen: false,
    items: [
      { icon: DollarSign, label: "Currency", path: "/dashboard/currency", isNew: true },
      { icon: FileText, label: "Document Vault", path: "/dashboard/documents", isNew: true },
      { icon: Share2, label: "Trip Sharing", path: "/dashboard/social", isNew: true },
      { icon: Luggage, label: "Packing AI", path: "/dashboard/packing", isNew: true },
      { icon: Wifi, label: "eSIM & VPN", path: "/dashboard/connectivity", isNew: true },
    ],
  },
];

const serviceItems = [
  { icon: Hotel, label: "Hotels", path: "/dashboard/hotels", color: "from-blue-500 to-blue-600" },
  { icon: UtensilsCrossed, label: "Food & Dining", path: "/dashboard/food", color: "from-orange-500 to-red-500" },
  { icon: Car, label: "Rides", path: "/dashboard/rides", color: "from-green-500 to-emerald-600" },
  { icon: ShoppingBag, label: "E-commerce", path: "/dashboard/shop", color: "from-purple-500 to-pink-500" },
];

const accountItems: MenuItem[] = [
  { icon: Bell, label: "Notifications", path: "/dashboard/notifications", hasBadge: true },
  { icon: User, label: "Profile", path: "/dashboard/profile" },
  { icon: CreditCard, label: "Payments", path: "/dashboard/payments" },
  { icon: Settings, label: "Settings", path: "/dashboard/settings" },
  { icon: Shield, label: "Privacy & Data", path: "/dashboard/privacy" },
];

/* ── Reusable link ── */
const SidebarLink = ({
  item,
  collapsed,
  isActive,
  badgeCount,
  onNavigate,
}: {
  item: MenuItem;
  collapsed: boolean;
  isActive: boolean;
  badgeCount?: number;
  onNavigate?: () => void;
}) => {
  const content = (
    <Link
      to={item.path}
      onClick={onNavigate}
      className={cn(
        "group flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 relative",
        isActive
          ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <div className="relative shrink-0">
        <item.icon className="w-[18px] h-[18px]" />
        {(badgeCount ?? 0) > 0 && collapsed && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
            {badgeCount! > 9 ? "9+" : badgeCount}
          </span>
        )}
      </div>
      {!collapsed && (
        <>
          <span className="text-[13px] font-medium flex-1 truncate">{item.label}</span>
          {item.isNew && !isActive && (
            <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-accent text-accent-foreground">
              NEW
            </span>
          )}
          {(badgeCount ?? 0) > 0 && (
            <span className={cn(
              "min-w-[20px] h-[20px] rounded-full text-[10px] font-bold flex items-center justify-center",
              isActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-destructive text-destructive-foreground"
            )}>
              {badgeCount! > 9 ? "9+" : badgeCount}
            </span>
          )}
        </>
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent side="right" className="font-medium">
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return content;
};

/* ── Collapsible group ── */
const CollapsibleGroup = ({
  group,
  collapsed,
  isActiveFn,
  getBadgeCount,
  onNavigate,
}: {
  group: MenuGroup;
  collapsed: boolean;
  isActiveFn: (path: string) => boolean;
  getBadgeCount: (path: string) => number;
  onNavigate?: () => void;
}) => {
  const hasActiveChild = group.items.some((item) => isActiveFn(item.path));
  const [open, setOpen] = useState(group.defaultOpen || hasActiveChild);

  useEffect(() => {
    if (hasActiveChild) setOpen(true);
  }, [hasActiveChild]);

  return (
    <div>
      {!collapsed ? (
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center justify-between w-full px-3 py-1.5 mb-1 group"
        >
          <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
            {group.title}
          </span>
          <ChevronDown
            className={cn(
              "w-3 h-3 text-muted-foreground/40 transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </button>
      ) : (
        <div className="h-px bg-border/50 mx-3 my-2" />
      )}
      <AnimatePresence initial={false}>
        {(open || collapsed) && (
          <motion.ul
            initial={collapsed ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-0.5 overflow-hidden"
          >
            {group.items.map((item) => (
              <li key={item.path}>
                <SidebarLink
                  item={item}
                  collapsed={collapsed}
                  isActive={isActiveFn(item.path)}
                  badgeCount={item.hasBadge ? getBadgeCount(item.path) : 0}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ── Inner sidebar content (shared between desktop & mobile) ── */
const SidebarInner = ({
  collapsed,
  userEmail,
  avatarUrl,
  fullName,
  isActive,
  getBadgeCount,
  onSignOut,
  onNavigate,
}: {
  collapsed: boolean;
  userEmail?: string;
  avatarUrl: string | null;
  fullName: string | null;
  isActive: (path: string) => boolean;
  getBadgeCount: (path: string) => number;
  onSignOut: () => void;
  onNavigate?: () => void;
}) => (
  <>
    {/* Logo */}
    <div className="h-14 flex items-center px-4 border-b border-border/50 shrink-0">
      <Link to="/" className="flex items-center gap-3" onClick={onNavigate}>
        <img
          src={import.meta.env.VITE_PUBLIC_URL ? `${import.meta.env.VITE_PUBLIC_URL}/assets/logo.png` : '/assets/logo.png'}
          alt="Aero"
          className="w-9 h-9 shrink-0"
        />
        {!collapsed && (
          <span className="font-display font-bold text-lg text-foreground">Aero</span>
        )}
      </Link>
    </div>

    {/* User Info */}
    {!collapsed && (
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/50">
          <Avatar className="w-9 h-9">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={fullName || "User"} />}
            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
              {fullName ? fullName.charAt(0).toUpperCase() : (userEmail ? userEmail.charAt(0).toUpperCase() : "U")}
            </AvatarFallback>
          </Avatar>
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-semibold text-foreground truncate">
              {fullName || userEmail || "Traveler"}
            </p>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <p className="text-[11px] text-muted-foreground">Online</p>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Scrollable Navigation */}
    <ScrollArea className="flex-1 px-2">
      <nav className="py-2 space-y-3">
        {menuGroups.map((group) => (
          <CollapsibleGroup
            key={group.title}
            group={group}
            collapsed={collapsed}
            isActiveFn={isActive}
            getBadgeCount={getBadgeCount}
            onNavigate={onNavigate}
          />
        ))}

        {/* Services */}
        <div>
          {!collapsed ? (
            <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest px-3 mb-1.5">
              Services
            </p>
          ) : (
            <div className="h-px bg-border/50 mx-3 my-2" />
          )}
          <ul className="space-y-0.5">
            {serviceItems.map((item) => {
              const active = isActive(item.path);
              const link = (
                <Link
                  to={item.path}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200",
                    active
                      ? `bg-gradient-to-r ${item.color} text-white shadow-md`
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <div className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                    active ? "bg-white/20" : `bg-gradient-to-br ${item.color}`
                  )}>
                    <item.icon className="w-3.5 h-3.5 text-white" />
                  </div>
                  {!collapsed && (
                    <span className="text-[13px] font-medium">{item.label}</span>
                  )}
                </Link>
              );

              return (
                <li key={item.path}>
                  {collapsed ? (
                    <Tooltip delayDuration={0}>
                      <TooltipTrigger asChild>{link}</TooltipTrigger>
                      <TooltipContent side="right" className="font-medium">{item.label}</TooltipContent>
                    </Tooltip>
                  ) : link}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Account */}
        <div>
          {!collapsed ? (
            <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest px-3 mb-1.5">
              Account
            </p>
          ) : (
            <div className="h-px bg-border/50 mx-3 my-2" />
          )}
          <ul className="space-y-0.5">
            {accountItems.map((item) => (
              <li key={item.path}>
                <SidebarLink
                  item={item}
                  collapsed={collapsed}
                  isActive={isActive(item.path)}
                  badgeCount={item.hasBadge ? getBadgeCount(item.path) : 0}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </ScrollArea>

    {/* Bottom */}
    <div className="p-2 border-t border-border/50 space-y-0.5 shrink-0">
      {[
        { icon: HelpCircle, label: "Help", onClick: () => {}, variant: "default" as const },
        { icon: LogOut, label: "Sign Out", onClick: onSignOut, variant: "danger" as const },
      ].map((btn) => {
        const content = (
          <button
            key={btn.label}
            onClick={btn.onClick}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-xl w-full transition-all duration-200",
              btn.variant === "danger"
                ? "text-destructive hover:bg-destructive/10"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <btn.icon className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span className="text-[13px] font-medium">{btn.label}</span>}
          </button>
        );

        return collapsed ? (
          <Tooltip key={btn.label} delayDuration={0}>
            <TooltipTrigger asChild>{content}</TooltipTrigger>
            <TooltipContent side="right" className="font-medium">{btn.label}</TooltipContent>
          </Tooltip>
        ) : content;
      })}
    </div>
  </>
);

/* ── Main exported component ── */
export const DashboardSidebar = ({ onSignOut, userEmail }: DashboardSidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadNotifications] = useState(2);
  const [pendingBookings, setPendingBookings] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string | null>(null);
  const location = useLocation();
  const { user } = useAuth();
  const isMobile = useIsMobile();

  // Close mobile sheet on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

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
    if (!user?.id) return;

    const fetchPendingBookings = async () => {
      const { count } = await supabase
        .from("bookings")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "pending");
      setPendingBookings(count || 0);
    };

    const fetchUnreadMessages = async () => {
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

    const channel = supabase
      .channel("sidebar_messages")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "business_messages",
        filter: `customer_id=eq.${user.id}`,
      }, () => fetchUnreadMessages())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const isActive = useCallback((path: string) => {
    if (path === "/dashboard") return location.pathname === "/dashboard";
    return location.pathname.startsWith(path);
  }, [location.pathname]);

  const getBadgeCount = useCallback((path: string) => {
    if (path === "/dashboard/notifications") return unreadNotifications;
    if (path === "/dashboard/upcoming") return pendingBookings;
    if (path === "/dashboard/messages") return unreadMessages;
    return 0;
  }, [unreadNotifications, pendingBookings, unreadMessages]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const sharedProps = {
    collapsed: isMobile ? false : collapsed,
    userEmail,
    avatarUrl,
    fullName,
    isActive,
    getBadgeCount,
    onSignOut,
    onNavigate: isMobile ? closeMobile : undefined,
  };

  /* ── Mobile: hamburger + sheet ── */
  if (isMobile) {
    return (
      <>
        {/* Floating hamburger button */}
        <button
          onClick={() => setMobileOpen(true)}
          className="fixed top-3 left-3 z-50 w-10 h-10 rounded-xl bg-card border border-border shadow-lg flex items-center justify-center text-foreground hover:bg-muted transition-colors"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-72 p-0 flex flex-col bg-card border-r border-border [&>button]:hidden">
            {/* Close button */}
            <button
              onClick={closeMobile}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarInner {...sharedProps} />
          </SheetContent>
        </Sheet>
      </>
    );
  }

  /* ── Desktop: sticky aside ── */
  return (
    <TooltipProvider>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 264 }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="h-screen sticky top-0 bg-card border-r border-border flex flex-col z-30"
      >
        <SidebarInner {...sharedProps} />

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-[72px] w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all shadow-sm hover:shadow-md"
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </motion.aside>
    </TooltipProvider>
  );
};

export default DashboardSidebar;
