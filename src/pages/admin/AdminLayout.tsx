import { useState, useEffect, useRef } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import {
  LayoutDashboard, Users, Building2, Shield, BarChart3,
  Settings, LogOut, ChevronLeft, ChevronRight, Bell,
  FileText, CreditCard, ToggleLeft, AlertTriangle, ShoppingBag, X, MapPin, LifeBuoy
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import type { User } from "@supabase/supabase-js";

interface AdminNotification {
  id: string;
  type: "booking" | "safety";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

const adminMenuItems = [
  { icon: LayoutDashboard, label: "Overview", path: "/admin" },
  { icon: Users, label: "Users", path: "/admin/users" },
  { icon: Building2, label: "Businesses", path: "/admin/businesses" },
  { icon: Shield, label: "Verification", path: "/admin/verification" },
  { icon: FileText, label: "Moderation", path: "/admin/moderation" },
  { icon: CreditCard, label: "Commissions", path: "/admin/commissions" },
  { icon: BarChart3, label: "Analytics", path: "/admin/analytics" },
  { icon: AlertTriangle, label: "Safety", path: "/admin/safety" },
  { icon: ToggleLeft, label: "Feature Toggles", path: "/admin/features" },
  { icon: MapPin, label: "Location Tracker", path: "/admin/locations" },
  { icon: LifeBuoy, label: "Support Tickets", path: "/admin/support" },
  { icon: Settings, label: "Settings", path: "/admin/settings" },
];

export default function AdminLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { navigate("/auth"); return; }
      setUser(session.user);

      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!data) { navigate("/dashboard"); return; }
      setIsAdmin(true);
      setLoading(false);
    };
    checkAdmin();
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  // Real-time subscriptions for bookings and safety signals
  useEffect(() => {
    if (!isAdmin) return;

    const bookingChannel = supabase
      .channel("admin_bookings_rt")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "business_bookings" }, (payload) => {
        const row = payload.new as any;
        setNotifications(prev => [{
          id: `booking-${row.id}`,
          type: "booking" as const,
          title: "New Booking",
          message: `${row.customer_name} booked for ${row.booking_date}`,
          timestamp: row.created_at,
          read: false,
        }, ...prev].slice(0, 50));
      })
      .subscribe();

    const safetyChannel = supabase
      .channel("admin_safety_rt")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "safety_signals" }, (payload) => {
        const row = payload.new as any;
        setNotifications(prev => [{
          id: `safety-${row.id}`,
          type: "safety" as const,
          title: "Safety Alert",
          message: `${row.title} (${row.category}, severity ${row.severity}/5)`,
          timestamp: row.created_at,
          read: false,
        }, ...prev].slice(0, 50));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(bookingChannel);
      supabase.removeChannel(safetyChannel);
    };
  }, [isAdmin]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 260 }}
        className="h-screen sticky top-0 bg-card border-r border-border flex flex-col"
      >
        <div className="p-4 border-b border-border">
          <Link to="/admin" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-destructive-foreground" />
            </div>
            {!collapsed && (
              <span className="font-display font-bold text-lg">Admin Panel</span>
            )}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {adminMenuItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== "/admin" && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <button onClick={handleSignOut} className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-destructive hover:bg-destructive/10 transition-all">
            <LogOut className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
          </button>
        </div>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-7 h-7 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all shadow-sm"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </motion.aside>

      {/* Main */}
      <main className="flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-bold text-xl">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative" ref={notifRef}>
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full relative"
                  onClick={() => setShowNotifications(!showNotifications)}
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Button>

                <AnimatePresence>
                  {showNotifications && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-12 w-96 max-h-[28rem] bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50"
                    >
                      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                        <h3 className="font-semibold text-sm">Notifications</h3>
                        <div className="flex items-center gap-2">
                          {unreadCount > 0 && (
                            <button onClick={markAllRead} className="text-xs text-primary hover:underline">
                              Mark all read
                            </button>
                          )}
                          <button onClick={() => setShowNotifications(false)}>
                            <X className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </div>
                      </div>
                      <div className="overflow-y-auto max-h-[22rem]">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                            No notifications yet. New bookings and safety alerts will appear here in real-time.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={cn(
                                "px-4 py-3 border-b border-border/50 flex items-start gap-3 hover:bg-muted/50 transition-colors cursor-pointer",
                                !n.read && "bg-primary/5"
                              )}
                              onClick={() => {
                                setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x));
                                if (n.type === "booking") navigate("/admin/businesses");
                                else navigate("/admin/safety");
                                setShowNotifications(false);
                              }}
                            >
                              <div className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                                n.type === "booking" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
                              )}>
                                {n.type === "booking" ? <ShoppingBag className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm">{n.title}</span>
                                  {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5 truncate">{n.message}</p>
                                <p className="text-[10px] text-muted-foreground/70 mt-1">
                                  {new Date(n.timestamp).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <div className="p-6">
          <Outlet context={{ user }} />
        </div>
      </main>
    </div>
  );
}

