import { motion } from "framer-motion";
import { Check, X, ShieldCheck, Wallet, Sparkles, Brain, WifiOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const rows = [
  { icon: Wallet, label: "Pricing", others: "Hidden fees at checkout", aero: "Final price upfront with full breakdown" },
  { icon: ShieldCheck, label: "Listings", others: "Misleading photos & reviews", aero: "Real traveler images + Confidence Score" },
  { icon: Sparkles, label: "After booking", others: "You're on your own", aero: "Full trip companion before, during & after" },
  { icon: Brain, label: "Personalization", others: "Same results for everyone", aero: "AI memory learns your style across trips" },
  { icon: WifiOff, label: "Connectivity", others: "Useless without internet", aero: "Offline-first: itineraries & info anywhere" },
];

export const WhyAeroSection = () => {
  return (
    <section className="py-20 px-6 bg-gradient-to-b from-background via-secondary/5 to-background">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="inline-block text-xs uppercase tracking-widest text-primary font-medium mb-3">Different by design</span>
          <h2 className="font-display text-4xl md:text-5xl mb-4">Why AeroTravels is Better</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Booking sites end at checkout. Aero stays with you the whole way — transparent, intelligent, human.
          </p>
        </motion.div>

        <div className="grid gap-3">
          {/* Headers */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-5 text-xs uppercase tracking-wider text-muted-foreground font-medium">
            <div className="col-span-3" />
            <div className="col-span-4">Booking.com · Agoda · Airbnb</div>
            <div className="col-span-5 text-primary">AeroTravels</div>
          </div>

          {rows.map((r, i) => (
            <motion.div
              key={r.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
            >
              <Card className="p-5 grid md:grid-cols-12 gap-4 items-center hover:border-primary/30 transition-colors">
                <div className="md:col-span-3 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                    <r.icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="font-medium text-sm">{r.label}</span>
                </div>
                <div className="md:col-span-4 flex items-start gap-2 text-sm text-muted-foreground">
                  <X className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                  <span>{r.others}</span>
                </div>
                <div className="md:col-span-5 flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-secondary mt-0.5 shrink-0" />
                  <span className="font-medium">{r.aero}</span>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-10 text-center"
        >
          <Button asChild size="lg" className="rounded-full">
            <Link to="/aero">Open the Companion →</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
};
