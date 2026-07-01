import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Building2, Phone, Hotel, Car, Users, MapPin, Store, Sparkles } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type BusinessType = "hotel" | "tour_guide" | "transport" | "agency" | "merchant";

const businessTypes = [
  { value: "hotel" as BusinessType, label: "Hotel & Accommodation", icon: Hotel },
  { value: "tour_guide" as BusinessType, label: "Tour Guide & Experiences", icon: MapPin },
  { value: "transport" as BusinessType, label: "Transport Provider", icon: Car },
  { value: "agency" as BusinessType, label: "Travel Agency", icon: Users },
  { value: "merchant" as BusinessType, label: "Local Merchant", icon: Store },
];

export default function BusinessAuth() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType | "">("");
  const [phone, setPhone] = useState("");

  const [forgotMode, setForgotMode] = useState(false);
  const [resetSending, setResetSending] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: profile } = await supabase
          .from("business_profiles")
          .select("id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (profile) navigate("/business");
      }
    };
    checkSession();
  }, [navigate]);

  const handleForgotPassword = async () => {
    if (!email) {
      toast({ title: "Enter your email", description: "Type your email above, then click Forgot password.", variant: "destructive" });
      return;
    }
    setResetSending(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast({ title: "Reset email sent", description: "Check your inbox for a password reset link." });
      setForgotMode(false);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setResetSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        const { data: profile } = await supabase
          .from("business_profiles")
          .select("id")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (!profile) {
          toast({ title: "No business profile found", description: "Please sign up as a business user first.", variant: "destructive" });
          await supabase.auth.signOut();
          setIsLogin(false);
          return;
        }

        toast({ title: "Welcome back!", description: "Login successful." });
        navigate("/business");
      } else {
        if (!businessName || !businessType) {
          toast({ title: "Missing information", description: "Please fill in all required fields.", variant: "destructive" });
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { is_business: true } },
        });
        if (error) throw error;

        if (data.user) {
          await supabase.from("user_roles").insert({ user_id: data.user.id, role: "business" });

          const { error: profileError } = await supabase.from("business_profiles").insert({
            user_id: data.user.id,
            business_name: businessName,
            business_type: businessType,
            email,
            phone: phone || null,
            verification_status: "pending",
          });
          if (profileError) throw profileError;

          toast({ title: "Account created!", description: "Welcome to the business portal." });
          navigate("/business");
        }
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects — matching user Auth */}
      <div className="absolute inset-0 gradient-mesh opacity-50" />
      <div className="blob blob-primary w-[600px] h-[600px] -top-40 -right-40" />
      <div className="blob blob-secondary w-[400px] h-[400px] -bottom-40 -left-40" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass-strong rounded-3xl p-8 shadow-elevated">
          {/* Logo — Aero branding */}
          <motion.div className="flex items-center justify-center gap-3 mb-2" whileHover={{ scale: 1.02 }}>
            <img src="/assets/logo.png" alt="Aero" className="w-12 h-12" />
            <span className="font-display font-bold text-2xl text-foreground">Aero</span>
          </motion.div>
          <p className="text-center text-sm text-muted-foreground mb-8 flex items-center justify-center gap-1.5">
            <Building2 className="w-4 h-4" />
            Business Portal
          </p>

          {/* Toggle */}
          <div className="flex gap-2 p-1 bg-muted rounded-full mb-8">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 rounded-full text-sm font-medium transition-all ${
                isLogin ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 rounded-full text-sm font-medium transition-all ${
                !isLogin ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign Up
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={isLogin ? "login" : "signup"}
              initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isLogin ? 20 : -20 }}
              transition={{ duration: 0.3 }}
              onSubmit={handleSubmit}
              className="space-y-5"
            >
              {!isLogin && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Business Name *</label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Your business name"
                        required
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-border bg-background/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Business Type *</label>
                    <Select value={businessType} onValueChange={(v) => setBusinessType(v as BusinessType)}>
                      <SelectTrigger className="rounded-xl border-border bg-background/50 py-3 h-auto">
                        <SelectValue placeholder="Select your business type" />
                      </SelectTrigger>
                      <SelectContent>
                        {businessTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            <div className="flex items-center gap-2">
                              <type.icon className="w-4 h-4" />
                              <span>{type.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 234 567 8900"
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-border bg-background/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Email *</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="business@example.com"
                    required
                    className="w-full pl-12 pr-4 py-3 rounded-xl border border-border bg-background/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Password *</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="w-full pl-12 pr-12 py-3 rounded-xl border border-border bg-background/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
              </div>

              {isLogin && (
                <div className="flex justify-end -mt-2">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={resetSending}
                    className="text-sm text-primary hover:underline font-medium disabled:opacity-50"
                  >
                    {resetSending ? "Sending..." : "Forgot password?"}
                  </button>
                </div>
              )}
              </div>

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-3.5 rounded-xl gradient-primary text-primary-foreground font-bold shadow-glow flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : (
                  <>
                    {isLogin ? "Login" : "Create Account"}
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </motion.button>
            </motion.form>
          </AnimatePresence>

          {!isLogin && (
            <div className="mt-6 p-4 rounded-xl bg-primary/5 border border-primary/20">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-primary mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-foreground">Why join Aero?</p>
                  <ul className="mt-2 space-y-1 text-muted-foreground">
                    <li>• AI-powered pricing optimization</li>
                    <li>• Real-time booking management</li>
                    <li>• Smart availability scheduling</li>
                    <li>• Revenue analytics & insights</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          <p className="text-center text-sm text-muted-foreground mt-6">
            {isLogin ? "New partner? " : "Already have an account? "}
            <button onClick={() => setIsLogin(!isLogin)} className="text-primary font-medium hover:underline">
              {isLogin ? "Create a business account" : "Login"}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
