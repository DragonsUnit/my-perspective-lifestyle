import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Briefcase, Hammer, Heart, Sparkles, ArrowRight, Clock, Plane, Hotel,
  Utensils, Map, Music, Camera, Calendar, Wallet, Shield, Gamepad2,
  Globe, Compass, Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type PersonaId = "businessman" | "man" | "woman" | "kids";

interface Quick {
  icon: any;
  label: string;
  to: string;
}

interface Persona {
  id: PersonaId;
  title: string;
  tagline: string;
  promise: string;
  icon: any;
  gradient: string;
  accent: string;
  pillars: { icon: any; title: string; desc: string }[];
  quickActions: Quick[];
  cta: { label: string; to: string };
}

const PERSONAS: Persona[] = [
  {
    id: "businessman",
    title: "For the Businessman",
    tagline: "Time is the asset.",
    promise:
      "Reclaim hours every week. Auto-booked flights, frictionless rides, expense-ready receipts and an AI agent that handles logistics while you focus on the meeting.",
    icon: Briefcase,
    gradient: "from-primary/30 via-primary/10 to-background",
    accent: "text-primary",
    pillars: [
      { icon: Clock, title: "Save 6+ hrs / trip", desc: "Aero Agent books flights, hotels, calendar — end-to-end." },
      { icon: Plane, title: "Priority lanes", desc: "Lounge filters, fastest connections, on-time scoring." },
      { icon: Wallet, title: "Auto receipts", desc: "Itemized PDFs sent to your inbox for expense reports." },
    ],
    quickActions: [
      { icon: Sparkles, label: "Run Aero Agent", to: "/aero/agent" },
      { icon: Plane, label: "Find a flight", to: "/flights" },
      { icon: Hotel, label: "Book a hotel", to: "/hotels" },
      { icon: Calendar, label: "Plan trip", to: "/aero/plan" },
    ],
    cta: { label: "Open Executive Mode", to: "/aero/agent" },
  },
  {
    id: "man",
    title: "For the Working Man",
    tagline: "Work without friction.",
    promise:
      "Get to the job, earn on the move and keep your day moving. Rider tools, fast food orders, route guardian and reliable navigation built for boots-on-the-ground days.",
    icon: Hammer,
    gradient: "from-secondary/30 via-secondary/10 to-background",
    accent: "text-secondary",
    pillars: [
      { icon: Compass, title: "Reliable routes", desc: "Live traffic & safety signals from real travelers." },
      { icon: Utensils, title: "Fuel fast", desc: "Order lunch in 2 taps, ready when you arrive." },
      { icon: Shield, title: "Guardian mode", desc: "Disruption alerts, weather & area risk in real time." },
    ],
    quickActions: [
      { icon: Map, label: "Open map", to: "/dashboard/map" },
      { icon: Utensils, label: "Order food", to: "/food" },
      { icon: Hammer, label: "Rider portal", to: "/rider" },
      { icon: Shield, label: "Safety", to: "/dashboard/safety" },
    ],
    cta: { label: "Open Work Mode", to: "/dashboard/map" },
  },
  {
    id: "woman",
    title: "For Her",
    tagline: "Feel every moment.",
    promise:
      "A companion that listens. Mood-aware suggestions, soundscapes, memory keeper, wellness rituals and curated stays that match how you want to feel today.",
    icon: Heart,
    gradient: "from-accent/30 via-accent/10 to-background",
    accent: "text-accent",
    pillars: [
      { icon: Heart, title: "Mood-aware", desc: "Recommendations tuned to your energy & mood." },
      { icon: Music, title: "Calm soundscapes", desc: "ElevenLabs-crafted ambient audio anywhere." },
      { icon: Camera, title: "Memory keeper", desc: "AI-captioned moments, privately stored." },
    ],
    quickActions: [
      { icon: Heart, label: "Mood & Energy", to: "/dashboard/mood" },
      { icon: Music, label: "Soundscapes", to: "/dashboard/soundscapes" },
      { icon: Camera, label: "Memories", to: "/dashboard/memories" },
      { icon: Hotel, label: "Curated stays", to: "/hotels" },
    ],
    cta: { label: "Open Feel Mode", to: "/dashboard/mood" },
  },
  {
    id: "kids",
    title: "For the Kids",
    tagline: "Pure joy, every trip.",
    promise:
      "Discover, play and learn. Snap-to-discover wildlife, AR time-layers, family-friendly stays, playful soundscapes and parent-approved itineraries.",
    icon: Sparkles,
    gradient: "from-yellow-400/30 via-orange-300/10 to-background",
    accent: "text-yellow-500",
    pillars: [
      { icon: Camera, title: "Snap & discover", desc: "Point the camera — AI explains everything." },
      { icon: Gamepad2, title: "AR adventures", desc: "Time-travel layers turn sights into stories." },
      { icon: Globe, title: "Family routes", desc: "Kid-tested stops, snacks and rest breaks built-in." },
    ],
    quickActions: [
      { icon: Camera, label: "Snap discover", to: "/dashboard/snap" },
      { icon: Gamepad2, label: "AR experience", to: "/dashboard/ar" },
      { icon: Music, label: "Playful sounds", to: "/dashboard/soundscapes" },
      { icon: Map, label: "Family map", to: "/dashboard/map" },
    ],
    cta: { label: "Open Joy Mode", to: "/dashboard/snap" },
  },
];

const STORAGE_KEY = "aero-persona";

export default function Ecosystem() {
  const [active, setActive] = useState<PersonaId>("businessman");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as PersonaId | null;
    if (saved && PERSONAS.find((p) => p.id === saved)) setActive(saved);
  }, []);

  const onPick = (id: PersonaId) => {
    setActive(id);
    localStorage.setItem(STORAGE_KEY, id);
  };

  const persona = PERSONAS.find((p) => p.id === active)!;
  const Icon = persona.icon;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          className={`absolute inset-0 bg-gradient-to-br ${persona.gradient} transition-colors duration-700`}
        />
        <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl"
          >
            <Badge variant="outline" className="mb-4 backdrop-blur-md bg-background/40">
              <Sparkles className="w-3 h-3 mr-1" /> One app, four lives
            </Badge>
            <h1 className="text-4xl md:text-6xl font-display font-bold tracking-tight">
              A stable ecosystem for{" "}
              <span className={persona.accent}>every traveler.</span>
            </h1>
            <p className="text-lg text-muted-foreground mt-4">
              Pick the mode that matches your moment. The whole app rearranges
              itself around what matters to you.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/dashboard/rewards">
                <Button size="lg" className="rounded-full gap-2">
                  <Star className="w-4 h-4" /> Open Rewards
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button size="lg" variant="outline" className="rounded-full gap-2 backdrop-blur-md bg-background/40">
                  Go to Dashboard <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Persona Selector */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {PERSONAS.map((p, i) => {
            const PIcon = p.icon;
            const isActive = p.id === active;
            return (
              <motion.button
                key={p.id}
                onClick={() => onPick(p.id)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                className={`relative rounded-2xl p-4 text-left border transition-all backdrop-blur-md ${
                  isActive
                    ? "border-primary bg-primary/5 shadow-lg shadow-primary/10"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-gradient-to-br ${p.gradient}`}
                >
                  <PIcon className={`w-5 h-5 ${p.accent}`} />
                </div>
                <div className="font-display font-semibold text-sm">{p.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {p.tagline}
                </div>
                {isActive && (
                  <motion.div
                    layoutId="persona-dot"
                    className="absolute top-3 right-3 w-2 h-2 rounded-full bg-primary"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Active Persona Detail */}
      <AnimatePresence mode="wait">
        <motion.section
          key={persona.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35 }}
          className="max-w-6xl mx-auto px-6 pb-16"
        >
          <Card className="overflow-hidden border-border/60">
            <div className={`p-8 md:p-10 bg-gradient-to-br ${persona.gradient}`}>
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-background/70 backdrop-blur flex items-center justify-center">
                  <Icon className={`w-7 h-7 ${persona.accent}`} />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl md:text-3xl font-display font-bold">
                    {persona.title}
                  </h2>
                  <p className={`text-sm font-medium mt-1 ${persona.accent}`}>
                    {persona.tagline}
                  </p>
                  <p className="text-muted-foreground mt-3 max-w-2xl">
                    {persona.promise}
                  </p>
                </div>
              </div>
            </div>

            {/* Pillars */}
            <div className="grid md:grid-cols-3 gap-px bg-border">
              {persona.pillars.map((pillar, i) => {
                const PI = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.06 }}
                    className="bg-card p-6"
                  >
                    <PI className={`w-5 h-5 mb-3 ${persona.accent}`} />
                    <div className="font-semibold text-sm">{pillar.title}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {pillar.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>

            {/* Quick actions */}
            <div className="p-6 md:p-8 bg-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-semibold text-lg">
                  Jump straight in
                </h3>
                <Star className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {persona.quickActions.map((q, i) => {
                  const QI = q.icon;
                  return (
                    <motion.div
                      key={q.label}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.05 }}
                    >
                      <Link
                        to={q.to}
                        className="group flex items-center gap-3 p-3 rounded-xl border border-border bg-background hover:border-primary/50 hover:bg-primary/5 transition-all"
                      >
                        <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center group-hover:bg-primary/10">
                          <QI className={`w-4 h-4 ${persona.accent}`} />
                        </div>
                        <span className="text-sm font-medium">{q.label}</span>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Button asChild size="lg" className="rounded-full">
                  <Link to={persona.cta.to}>
                    {persona.cta.label}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-full">
                  <Link to="/dashboard">Open full dashboard</Link>
                </Button>
              </div>
            </div>
          </Card>

          {/* Ecosystem footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-10 text-center text-sm text-muted-foreground"
          >
            One ecosystem · Four modes · Synced across every device.
          </motion.div>
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
