import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Compass, Sparkles, Bell, Globe2, TrendingUp, Users, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import TravelFeed, { type FeedFilter } from "./dashboard/TravelFeed";

const FILTERS: { id: FeedFilter; label: string; icon: typeof TrendingUp; hint: string }[] = [
  { id: "trending", label: "Trending", icon: TrendingUp, hint: "Most loved moments right now" },
  { id: "following", label: "Following", icon: Users, hint: "Posts from your travel circle" },
  { id: "saved", label: "Saved", icon: Bookmark, hint: "Moments you bookmarked" },
];

const Wanderfeed = () => {
  const [filter, setFilter] = useState<FeedFilter>("trending");
  const activeHint = FILTERS.find((f) => f.id === filter)?.hint ?? "";
  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute top-1/3 -right-40 w-[480px] h-[480px] rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-[420px] h-[420px] rounded-full bg-primary/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, hsl(var(--foreground)) 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />
      </div>

      {/* Sticky top bar */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/50"
      >
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="rounded-full shrink-0"
              aria-label="Back to dashboard"
            >
              <Link to="/dashboard">
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>
            <Link to="/wanderfeed" className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary via-accent to-primary flex items-center justify-center shadow-lg shadow-primary/30 shrink-0">
                <Compass className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="hidden sm:block min-w-0">
                <h1 className="text-base font-bold leading-tight bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
                  Wanderfeed
                </h1>
                <p className="text-[10px] text-muted-foreground leading-tight flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> Live travel moments
                </p>
              </div>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {FILTERS.map((f) => {
              const Icon = f.icon;
              const active = filter === f.id;
              return (
                <Button
                  key={f.id}
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "rounded-full text-xs transition-all",
                    active
                      ? "bg-gradient-to-r from-primary/15 to-accent/15 text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" /> {f.label}
                </Button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary animate-pulse" />
            </Button>
          </div>
        </div>
      </motion.header>

      {/* Centered full-height feed */}
      <main className="relative">
        <div className="max-w-6xl mx-auto px-4 md:px-6 pt-4 md:pt-6">
          {/* Explore filters bar */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5"
          >
            <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-none">
              {FILTERS.map((f) => {
                const Icon = f.icon;
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    aria-pressed={active}
                    className={cn(
                      "group relative inline-flex items-center gap-2 rounded-full px-4 h-10 text-sm font-medium whitespace-nowrap transition-all border",
                      active
                        ? "bg-gradient-to-r from-primary to-accent text-primary-foreground border-transparent shadow-lg shadow-primary/25"
                        : "bg-background/60 backdrop-blur-sm text-foreground border-border/60 hover:border-primary/40 hover:bg-background"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", active ? "text-primary-foreground" : "text-primary")} />
                    {f.label}
                    {active && (
                      <motion.span
                        layoutId="filter-glow"
                        className="absolute inset-0 -z-10 rounded-full bg-primary/20 blur-xl"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <AnimatePresence mode="wait">
              <motion.p
                key={filter}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.2 }}
                className="text-xs text-muted-foreground flex items-center gap-1.5 sm:justify-end"
              >
                <Sparkles className="w-3 h-3 text-primary" /> {activeHint}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 pb-6 md:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={filter}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              <TravelFeed filter={filter} />
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="max-w-6xl mx-auto px-4 md:px-6 pb-10 pt-4 text-center text-xs text-muted-foreground">
          <p>
            Wanderfeed · Stories from travelers around the world ·{" "}
            <Link to="/dashboard" className="text-primary hover:underline">
              Back to dashboard
            </Link>
          </p>
        </footer>
      </main>
    </div>
  );
};

export default Wanderfeed;
