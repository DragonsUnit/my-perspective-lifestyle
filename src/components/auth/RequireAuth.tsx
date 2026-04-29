import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

interface RequireAuthProps {
  children: React.ReactNode;
  /** If true, also require user.email_confirmed_at to be set */
  requireVerified?: boolean;
}

/**
 * Strict auth guard.
 * - Redirects unauthenticated users to /auth (preserving intended path)
 * - Optionally enforces email verification (default: true)
 */
export const RequireAuth = ({ children, requireVerified = true }: RequireAuthProps) => {
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!session?.user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname + location.search }} />;
  }

  if (requireVerified) {
    const isOAuth = (session.user.app_metadata?.providers ?? [session.user.app_metadata?.provider]).some(
      (p) => p && p !== "email",
    );
    const verified = !!session.user.email_confirmed_at || isOAuth;
    if (!verified) {
      return <Navigate to="/auth?verify=1" replace />;
    }
  }

  return <>{children}</>;
};

export default RequireAuth;
