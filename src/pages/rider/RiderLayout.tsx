import { useEffect, useState } from "react";
import { Outlet, useNavigate, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bike, LayoutDashboard, Package, MapPin, CheckCircle, LogOut, User, Bell, BarChart3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import IncomingCallBanner from "@/components/video/IncomingCallBanner";

const NAV_ITEMS = [
  { to: "/rider", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/rider/active", icon: Package, label: "Active" },
  { to: "/rider/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/rider/history", icon: CheckCircle, label: "History" },
  { to: "/rider/profile", icon: User, label: "Profile" },
];

export default function RiderLayout() {
  const navigate = useNavigate();
  const [rider, setRider] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/rider/auth"); return; }

      const { data } = await supabase.from("delivery_riders")
        .select("*").eq("user_id", session.user.id).single();

      if (!data) { navigate("/rider/auth"); return; }
      setRider(data);
      setLoading(false);
    };
    init();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/rider/auth");
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Bike className="w-8 h-8 animate-pulse text-emerald-500" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b bg-card/90 backdrop-blur-xl px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <Bike className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h1 className="font-display font-bold text-sm">Aero Rider</h1>
              <p className="text-xs text-muted-foreground">{rider?.full_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={rider?.is_available ? "default" : "secondary"}
              className={rider?.is_available ? "bg-emerald-500 text-white" : ""}>
              {rider?.is_available ? "Online" : "Offline"}
            </Badge>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Incoming Call Banner */}
      <IncomingCallBanner userId={rider?.user_id} />

      {/* Main content */}
      <main className="max-w-5xl mx-auto p-4 pb-24">
        <Outlet context={{ rider, setRider }} />
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t">
        <div className="max-w-5xl mx-auto flex justify-around py-2">
          {NAV_ITEMS.map(item => (
            <NavLink key={item.to} to={item.to} end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-colors ${
                  isActive ? "text-emerald-500" : "text-muted-foreground hover:text-foreground"
                }`
              }>
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
