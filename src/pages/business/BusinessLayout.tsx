import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BusinessSidebar } from "@/components/business/BusinessSidebar";
import type { User } from "@supabase/supabase-js";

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

export default function BusinessLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/business/auth");
      }
    });

    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        navigate("/business/auth");
        return;
      }
      
      setUser(session.user);

      // Fetch business profile
      const { data: profileData, error } = await supabase
        .from("business_profiles")
        .select("*")
        .eq("user_id", session.user.id)
        .single();

      if (error || !profileData) {
        navigate("/business/auth");
        return;
      }

      setProfile(profileData);
      setLoading(false);
    };

    fetchData();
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
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex w-full">
      <BusinessSidebar 
        profile={profile} 
        onSignOut={handleSignOut} 
        currentPath={location.pathname}
      />
      <main className="flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              {profile?.verification_status === "pending" && (
                <div className="text-sm text-yellow-600 dark:text-yellow-400 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
                  Verification pending - Complete your profile to unlock all features
                </div>
              )}
            </div>
            <ThemeToggle />
          </div>
        </header>
        <div className="p-6">
          <Outlet context={{ user, profile }} />
        </div>
      </main>
    </div>
  );
}
