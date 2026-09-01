import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Search, Hotel, Utensils, Ticket, Plane, Car, MapPin, Award, ArrowRight,
  Heart, TrendingUp, ChevronRight, Sparkles, ShieldCheck, Quote,
} from "lucide-react";
import Header from "@/components/Header";
import { Seo } from "@/components/Seo";
import { PageTransition } from "@/components/PageTransition";
import { cn } from "@/lib/utils";

/* ---------- TripAdvisor-style bubble rating ---------- */
const Bubbles = ({ rating, size = 10 }: { rating: number; size?: number }) => (
  <span className="inline-flex items-center gap-[3px]" aria-label={`${rating} out of 5 bubbles`}>
    {[1, 2, 3, 4, 5].map((i) => {
      const filled = rating >= i - 0.25;
      const half = !filled && rating >= i - 0.75;
      return (
        <span
          key={i}
          style={{ width: size, height: size }}
          className={cn(
            "rounded-full border-2 border-secondary inline-block",
            filled && "bg-secondary",
            half && "bg-gradient-to-r from-secondary to-transparent",
          )}
        />
      );
    })}
  </span>
);

/* ---------- data ---------- */
const searchTabs = [
  { key: "all", label: "Search All", icon: Search, to: "/smart-search" },
  { key: "hotels", label: "Hotels", icon: Hotel, to: "/hotels" },
  { key: "things", label: "Things to Do", icon: Ticket, to: "/services" },
  { key: "restaurants", label: "Restaurants", icon: Utensils, to: "/food" },
  { key: "flights", label: "Flights", icon: Plane, to: "/flights" },
];

const quickCats = [
  { label: "Hotels", icon: Hotel, to: "/hotels" },
  { label: "Things to Do", icon: Ticket, to: "/services" },
  { label: "Restaurants", icon: Utensils, to: "/food" },
  { label: "Flights", icon: Plane, to: "/flights" },
  { label: "Rides", icon: Car, to: "/rides" },
  { label: "Trip Planner", icon: Sparkles, to: "/dashboard/trip-planner" },
];

const winners = [
  { name: "Colombo, Sri Lanka", image: "https://images.unsplash.com/photo-1586183189334-1d0d8b8de5a0?w=800&q=80", rating: 4.8, reviews: "12,940", tag: "Best of the Best" },
  { name: "Bali, Indonesia", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80", rating: 4.9, reviews: "48,102", tag: "Travelers' Choice" },
  { name: "Santorini, Greece", image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800&q=80", rating: 4.7, reviews: "33,551", tag: "Travelers' Choice" },
  { name: "Kyoto, Japan", image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&q=80", rating: 4.8, reviews: "27,806", tag: "Best of the Best" },
];

const thingsToDo = [
  { name: "Sunrise Hike at Mount Batur", image: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=800&q=80", rating: 4.9, reviews: "8,120", price: "from $42", city: "Bali" },
  { name: "Galle Fort Heritage Walk", image: "https://images.unsplash.com/photo-1566296314736-6eaac1ca0cb9?w=800&q=80", rating: 4.6, reviews: "2,431", price: "from $18", city: "Galle" },
  { name: "Caldera Sunset Catamaran", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80", rating: 4.8, reviews: "6,977", price: "from $96", city: "Santorini" },
  { name: "Arashiyama Bamboo & Tea", image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=800&q=80", rating: 4.7, reviews: "5,204", price: "from $55", city: "Kyoto" },
];

const stays = [
  { name: "The Cliffside Retreat", image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80", rating: 4.8, reviews: "1,204", price: "$182", city: "Unawatuna" },
  { name: "Palm Grove Boutique", image: "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800&q=80", rating: 4.5, reviews: "812", price: "$96", city: "Colombo" },
  { name: "Rice Terrace Eco Lodge", image: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80", rating: 4.9, reviews: "2,660", price: "$140", city: "Ubud" },
  { name: "Blue Dome Suites", image: "https://images.unsplash.com/photo-1596436889106-be35e843f974?w=800&q=80", rating: 4.7, reviews: "1,933", price: "$246", city: "Oia" },
];

const reviews = [
  { author: "Anna M.", initials: "AM", place: "Rice Terrace Eco Lodge", rating: 5, text: "Aero flagged a road closure the morning of check-in and rerouted us. Nobody else does that." },
  { author: "Michael R.", initials: "MR", place: "Sunrise Hike at Mount Batur", rating: 5, text: "Booked at 11pm, guide confirmed in minutes, refund terms were crystal clear up front." },
  { author: "Sophie L.", initials: "SL", place: "Galle Fort Heritage Walk", rating: 4, text: "The offline voice guide kept narrating even with zero signal inside the fort." },
];

const guides = [
  { title: "7 days in Sri Lanka, coast to hills", image: "https://images.unsplash.com/photo-1552055568-f8f9a1cb1d80?w=800&q=80", kicker: "Itinerary" },
  { title: "How refund windows actually work", image: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&q=80", kicker: "Trust & money" },
  { title: "Where locals eat in Colombo", image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80", kicker: "Food guide" },
];

/* ---------- shared card bits ---------- */
const CardShell = ({ children, to }: { children: React.ReactNode; to: string }) => (
  <Link
    to={to}
    className="group block rounded-2xl border border-border bg-card overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5"
  >
    {children}
  </Link>
);

const SectionHead = ({ title, subtitle, to }: { title: string; subtitle?: string; to?: string }) => (
  <div className="flex items-end justify-between gap-4 mb-5">
    <div>
      <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
    </div>
    {to && (
      <Link to={to} className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-foreground underline decoration-2 underline-offset-4 hover:text-primary">
        See all <ChevronRight className="w-4 h-4" />
      </Link>
    )}
  </div>
);

const Index = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");

  const activeTab = searchTabs.find((t) => t.key === tab)!;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `${activeTab.to}?q=${encodeURIComponent(q)}` : activeTab.to);
  };

  return (
    <PageTransition>
      <Seo
        title="Aero — Plan, book and travel with a companion that stays with you"
        description="Search hotels, things to do, restaurants and flights, read verified traveler reviews, and get live trip support before, during and after your journey."
        path="/"
      />
      <Header />

      <main className="pt-24 pb-20">
        {/* ---------- HERO ---------- */}
        <section className="px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="relative rounded-3xl overflow-hidden border border-border">
              <img
                src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920&q=80"
                alt="Traveler looking out over a coastal road at golden hour"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
              <div className="relative px-5 sm:px-10 pt-16 pb-8 sm:pt-24 sm:pb-12 text-center">
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground max-w-3xl mx-auto"
                >
                  Where to next?
                </motion.h1>
                <p className="mt-3 text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
                  Real reviews, real prices, and a companion that keeps helping after you book.
                </p>

                {/* search tabs */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
                  {searchTabs.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setTab(t.key)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                        tab === t.key
                          ? "bg-foreground text-background"
                          : "bg-card/80 text-foreground border border-border hover:bg-muted",
                      )}
                    >
                      <t.icon className="w-4 h-4" />
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* search bar */}
                <form
                  onSubmit={submit}
                  className="mt-4 mx-auto max-w-2xl flex items-center gap-2 rounded-full bg-card border border-border p-2 pl-5 shadow-lg"
                >
                  <Search className="w-5 h-5 text-muted-foreground shrink-0" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Search ${activeTab.label === "Search All" ? "places, hotels, things to do" : activeTab.label.toLowerCase()}`}
                    className="flex-1 bg-transparent outline-none text-sm sm:text-base text-foreground placeholder:text-muted-foreground min-w-0"
                    aria-label="Search Aero"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-primary text-primary-foreground px-5 sm:px-6 py-2.5 text-sm font-bold hover:opacity-90 transition-opacity"
                  >
                    Search
                  </button>
                </form>
              </div>
            </div>

            {/* quick categories */}
            <div className="mt-6 grid grid-cols-3 sm:grid-cols-6 gap-3">
              {quickCats.map((c, i) => (
                <motion.div
                  key={c.label}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Link
                    to={c.to}
                    className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-2 py-4 text-center hover:border-primary/40 hover:shadow-md transition-all"
                  >
                    <span className="w-11 h-11 rounded-full bg-muted flex items-center justify-center">
                      <c.icon className="w-5 h-5 text-primary" />
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-foreground">{c.label}</span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- AWARDS BANNER ---------- */}
        <section className="px-4 sm:px-6 lg:px-8 mt-14">
          <div className="max-w-6xl mx-auto rounded-3xl border border-border bg-gradient-to-r from-secondary/10 via-card to-primary/10 p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-secondary/15 flex items-center justify-center shrink-0">
              <Award className="w-7 h-7 text-secondary" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-widest text-secondary">Travelers' Choice 2026</p>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground mt-1">The stays and experiences travelers loved most</h2>
              <p className="text-sm text-muted-foreground mt-1">Ranked from verified reviews left by travelers who actually booked.</p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-full bg-foreground text-background px-5 py-2.5 text-sm font-bold hover:opacity-90"
            >
              See winners <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* ---------- TOP DESTINATIONS ---------- */}
        <section className="px-4 sm:px-6 lg:px-8 mt-14">
          <div className="max-w-6xl mx-auto">
            <SectionHead title="Top destinations right now" subtitle="Trending with travelers this month" to="/travel" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {winners.map((d) => (
                <CardShell key={d.name} to="/travel">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img src={d.image} alt={d.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <span className="absolute top-3 left-3 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-bold text-foreground">{d.tag}</span>
                    <button
                      type="button"
                      onClick={(e) => e.preventDefault()}
                      aria-label="Save"
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-card/90 flex items-center justify-center hover:bg-card"
                    >
                      <Heart className="w-4 h-4 text-foreground" />
                    </button>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-sm sm:text-base text-foreground group-hover:underline">{d.name}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <Bubbles rating={d.rating} />
                      <span className="text-xs text-muted-foreground">{d.reviews} reviews</span>
                    </div>
                  </div>
                </CardShell>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- THINGS TO DO ---------- */}
        <section className="px-4 sm:px-6 lg:px-8 mt-14">
          <div className="max-w-6xl mx-auto">
            <SectionHead title="Things to do" subtitle="Tours and experiences with free cancellation" to="/services" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {thingsToDo.map((t) => (
                <CardShell key={t.name} to="/services">
                  <div className="aspect-[5/4] overflow-hidden">
                    <img src={t.image} alt={t.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="w-3 h-3" /> {t.city}
                    </div>
                    <h3 className="font-bold text-sm text-foreground mt-1 line-clamp-2 group-hover:underline">{t.name}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <Bubbles rating={t.rating} size={9} />
                      <span className="text-[11px] text-muted-foreground">{t.reviews}</span>
                    </div>
                    <p className="text-sm font-bold text-foreground mt-2">{t.price}<span className="font-normal text-muted-foreground text-xs"> / person</span></p>
                  </div>
                </CardShell>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- STAYS ---------- */}
        <section className="px-4 sm:px-6 lg:px-8 mt-14">
          <div className="max-w-6xl mx-auto">
            <SectionHead title="Places to stay" subtitle="Live prices, clear refund windows" to="/hotels" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {stays.map((s) => (
                <CardShell key={s.name} to="/hotels">
                  <div className="aspect-[5/4] overflow-hidden">
                    <img src={s.image} alt={s.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-sm text-foreground line-clamp-1 group-hover:underline">{s.name}</h3>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                      <MapPin className="w-3 h-3" /> {s.city}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Bubbles rating={s.rating} size={9} />
                      <span className="text-[11px] text-muted-foreground">{s.reviews}</span>
                    </div>
                    <div className="flex items-baseline gap-1 mt-2">
                      <span className="text-base font-bold text-foreground">{s.price}</span>
                      <span className="text-xs text-muted-foreground">/ night</span>
                    </div>
                    <span className="inline-block mt-2 text-[11px] font-semibold text-secondary">Free cancellation</span>
                  </div>
                </CardShell>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- REVIEWS ---------- */}
        <section className="px-4 sm:px-6 lg:px-8 mt-14">
          <div className="max-w-6xl mx-auto">
            <SectionHead title="Recent traveler reviews" subtitle="Only from travelers with a completed booking" />
            <div className="grid md:grid-cols-3 gap-4">
              {reviews.map((r) => (
                <div key={r.author} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center">{r.initials}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground">{r.author}</p>
                      <p className="text-xs text-muted-foreground truncate">{r.place}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <Bubbles rating={r.rating} size={9} />
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary">
                      <ShieldCheck className="w-3 h-3" /> Verified stay
                    </span>
                  </div>
                  <Quote className="w-4 h-4 text-muted-foreground mt-3" />
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{r.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- GUIDES ---------- */}
        <section className="px-4 sm:px-6 lg:px-8 mt-14">
          <div className="max-w-6xl mx-auto">
            <SectionHead title="Travel guides" subtitle="Written for real itineraries, not clicks" to="/community" />
            <div className="grid md:grid-cols-3 gap-4">
              {guides.map((g) => (
                <CardShell key={g.title} to="/community">
                  <div className="aspect-[16/9] overflow-hidden">
                    <img src={g.image} alt={g.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-primary">{g.kicker}</p>
                    <h3 className="font-bold text-base text-foreground mt-1 group-hover:underline">{g.title}</h3>
                  </div>
                </CardShell>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- COMPANION CTA ---------- */}
        <section className="px-4 sm:px-6 lg:px-8 mt-16">
          <div className="max-w-6xl mx-auto rounded-3xl border border-border bg-card p-7 sm:p-10 grid md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
                <TrendingUp className="w-4 h-4" /> What makes Aero different
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mt-3">Booking is the start, not the finish</h2>
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                Aero watches your trip for delays, closures and price drops, explains every refund window in plain language, and remembers what you liked for next time.
              </p>
              <div className="flex flex-wrap gap-3 mt-6">
                <Link to="/aero" className="rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-bold hover:opacity-90">
                  Open the companion
                </Link>
                <Link to="/auth" className="rounded-full border border-border px-5 py-2.5 text-sm font-bold text-foreground hover:bg-muted">
                  Create free account
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { t: "Live trip watch", d: "Delay & closure alerts" },
                { t: "Plain-language refunds", d: "No buried fine print" },
                { t: "Verified reviews only", d: "Booking-gated" },
                { t: "Remembers you", d: "Better picks each trip" },
              ].map((f) => (
                <div key={f.t} className="rounded-2xl border border-border bg-muted/40 p-4">
                  <p className="text-sm font-bold text-foreground">{f.t}</p>
                  <p className="text-xs text-muted-foreground mt-1">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </PageTransition>
  );
};

export default Index;
