import { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CompanionChatPanel } from "@/components/companion/CompanionChatPanel";
import { useLocationTracker } from "@/hooks/useLocationTracker";
import { MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import logo from "@/assets/logo.png";

export const DashboardLayout = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [companionOpen, setCompanionOpen] = useState(false);
  const navigate = useNavigate();
  useLocationTracker(!!user);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex w-full">
      <DashboardSidebar onSignOut={handleSignOut} userEmail={user?.email} />
      <main className="flex-1 overflow-x-hidden min-w-0">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border px-4 md:px-6 py-3 md:py-4">
          <div className="flex items-center justify-end gap-2">
            <div className="w-10 md:hidden" />
            <div className="flex-1" />
            <Button
              variant={companionOpen ? "default" : "outline"}
              size="sm"
              onClick={() => setCompanionOpen(!companionOpen)}
              className="gap-2 rounded-full"
            >
              <img src={logo} alt="Aero" className="w-4 h-4 rounded-full" />
              <span className="hidden sm:inline text-xs">Ask Aero</span>
            </Button>
            <ThemeToggle />
          </div>
        </header>
        <div className="p-4 md:p-6">
          <Outlet context={{ user }} />
        </div>
      </main>
      <CompanionChatPanel isOpen={companionOpen} onToggle={() => setCompanionOpen(false)} />

      {/* Mobile FAB */}
      <AnimatePresence>
        {!companionOpen && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            onClick={() => setCompanionOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-xl shadow-primary/30 md:hidden"
          >
            <img src={logo} alt="Aero" className="w-8 h-8 rounded-full" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DashboardLayout;
