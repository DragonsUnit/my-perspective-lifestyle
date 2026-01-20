import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Building2, Hotel, Car, Users, MapPin, Store, Eye, EyeOff, ArrowRight, Sparkles } from "lucide-react";

type BusinessType = "hotel" | "tour_guide" | "transport" | "agency" | "merchant";

const businessTypes = [
  { value: "hotel" as BusinessType, label: "Hotel & Accommodation", icon: Hotel, description: "Rooms, villas, resorts" },
  { value: "tour_guide" as BusinessType, label: "Tour Guide & Experiences", icon: MapPin, description: "Tours, activities, experiences" },
  { value: "transport" as BusinessType, label: "Transport Provider", icon: Car, description: "Cars, buses, transfers" },
  { value: "agency" as BusinessType, label: "Travel Agency", icon: Users, description: "Full travel packages" },
  { value: "merchant" as BusinessType, label: "Local Merchant", icon: Store, description: "Shops, restaurants, services" },
];

export default function BusinessAuth() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType | "">("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // Check if user has a business profile
        const { data: profile } = await supabase
          .from("business_profiles")
          .select("id")
          .eq("user_id", session.user.id)
          .single();
        
        if (profile) {
          navigate("/business");
        }
      }
    };
    checkSession();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        
        // Check for business profile
        const { data: profile } = await supabase
          .from("business_profiles")
          .select("id")
          .eq("user_id", data.user.id)
          .single();
        
        if (!profile) {
          toast({
            title: "No business profile found",
            description: "Please sign up as a business user first.",
            variant: "destructive",
          });
          await supabase.auth.signOut();
          setIsLogin(false);
          return;
        }
        
        toast({ title: "Welcome back!", description: "Login successful." });
        navigate("/business");
      } else {
        if (!businessName || !businessType) {
          toast({
            title: "Missing information",
            description: "Please fill in all required fields.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Sign up user
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { is_business: true }
          }
        });
        if (error) throw error;

        if (data.user) {
          // Add business role
          await supabase.from("user_roles").insert({
            user_id: data.user.id,
            role: "business"
          });

          // Create business profile
          const { error: profileError } = await supabase.from("business_profiles").insert({
            user_id: data.user.id,
            business_name: businessName,
            business_type: businessType,
            email: email,
            phone: phone || null,
            verification_status: "pending"
          });

          if (profileError) throw profileError;

          toast({
            title: "Account created!",
            description: "Welcome to the business portal. Complete your profile to get started.",
          });
          navigate("/business");
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 gradient-mesh opacity-50" />
      <div className="blob blob-primary w-96 h-96 -top-48 -left-48 animate-pulse-glow" />
      <div className="blob blob-secondary w-80 h-80 -bottom-40 -right-40 animate-float" />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-lg"
      >
        <Card className="glass-strong border-0 shadow-elevated">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mb-4">
              <Building2 className="w-8 h-8 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl font-display">
              {isLogin ? "Business Portal" : "Join as Business Partner"}
            </CardTitle>
            <CardDescription>
              {isLogin 
                ? "Access your business dashboard" 
                : "Start listing your services and grow your business"
              }
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name *</Label>
                    <Input
                      id="businessName"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Your business name"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Business Type *</Label>
                    <Select value={businessType} onValueChange={(v) => setBusinessType(v as BusinessType)}>
                      <SelectTrigger>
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
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 234 567 8900"
                    />
                  </div>
                </>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="business@example.com"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : (
                  <>
                    {isLogin ? "Sign In" : "Create Account"}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </form>
            
            <div className="mt-6 text-center">
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {isLogin ? "New partner? Create a business account" : "Already have an account? Sign in"}
              </button>
            </div>
            
            {!isLogin && (
              <div className="mt-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-primary mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-foreground">Why join us?</p>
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
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
