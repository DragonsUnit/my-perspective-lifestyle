import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Bike, Mail, Lock, User, Phone, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export default function RiderAuth() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: "", password: "", fullName: "", phone: "", vehicleType: "bicycle"
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email, password: form.password,
        });
        if (error) throw error;

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("No user");

        const { data: rider } = await supabase.from("delivery_riders")
          .select("id").eq("user_id", user.id).single();
        if (!rider) {
          toast({ title: "No rider profile found", description: "Please sign up as a rider first.", variant: "destructive" });
          setLoading(false);
          return;
        }
        navigate("/rider");
      } else {
        const { data: authData, error } = await supabase.auth.signUp({
          email: form.email, password: form.password,
          options: { data: { full_name: form.fullName } },
        });
        if (error) throw error;
        if (!authData.user) throw new Error("Signup failed");

        await supabase.from("delivery_riders").insert({
          user_id: authData.user.id,
          full_name: form.fullName,
          phone: form.phone,
          vehicle_type: form.vehicleType,
          is_active: false,
        });

        await supabase.from("user_roles").insert({
          user_id: authData.user.id, role: "user",
        });

        toast({ title: "Account created!", description: "Please check your email to verify, then log in." });
        setIsLogin(true);
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-background to-teal-950 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md">

        <div className="text-center mb-8">
          <motion.div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 mb-4"
            animate={{ rotate: [0, 5, -5, 0] }} transition={{ repeat: Infinity, duration: 4 }}>
            <Bike className="w-8 h-8 text-emerald-400" />
          </motion.div>
          <h1 className="text-3xl font-display font-bold text-foreground">Aero Rider</h1>
          <p className="text-muted-foreground mt-1">Deliver authentic local meals to travelers</p>
        </div>

        <Card className="border-emerald-500/20 bg-card/80 backdrop-blur-xl">
          <CardContent className="p-6">
            <div className="flex gap-2 mb-6">
              {["Login", "Sign Up"].map((t, i) => (
                <Button key={t} variant={i === 0 ? (isLogin ? "default" : "outline") : (!isLogin ? "default" : "outline")}
                  className="flex-1 rounded-xl" onClick={() => setIsLogin(i === 0)}>
                  {t}
                </Button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence mode="wait">
                {!isLogin && (
                  <motion.div key="signup-fields" initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="space-y-4 overflow-hidden">
                    <div>
                      <Label>Full Name</Label>
                      <div className="relative mt-1">
                        <User className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                        <Input className="pl-10" placeholder="Your full name" value={form.fullName}
                          onChange={e => setForm(p => ({ ...p, fullName: e.target.value }))} required={!isLogin} />
                      </div>
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <div className="relative mt-1">
                        <Phone className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                        <Input className="pl-10" placeholder="+1 234 567 890" value={form.phone}
                          onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
                      </div>
                    </div>
                    <div>
                      <Label>Vehicle Type</Label>
                      <Select value={form.vehicleType} onValueChange={v => setForm(p => ({ ...p, vehicleType: v }))}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bicycle">🚲 Bicycle</SelectItem>
                          <SelectItem value="motorcycle">🏍️ Motorcycle</SelectItem>
                          <SelectItem value="car">🚗 Car</SelectItem>
                          <SelectItem value="scooter">🛵 Scooter</SelectItem>
                          <SelectItem value="walking">🚶 Walking</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <Label>Email</Label>
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-10" type="email" placeholder="rider@email.com" value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
                </div>
              </div>
              <div>
                <Label>Password</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-10" type="password" placeholder="••••••••" value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
                </div>
              </div>

              <Button type="submit" className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ArrowRight className="w-4 h-4 mr-2" />}
                {isLogin ? "Sign In" : "Create Rider Account"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
