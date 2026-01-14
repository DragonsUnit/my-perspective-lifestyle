import { useState, useEffect, lazy, Suspense, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, 
  MapPin, 
  Calendar, 
  Users, 
  DollarSign,
  Loader2,
  Plane,
  Hotel,
  UtensilsCrossed,
  Camera,
  Mountain,
  Palette,
  Music,
  ShoppingBag,
  Heart,
  Compass,
  Clock,
  CheckCircle2,
  Luggage,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Star,
  Zap,
  Globe2,
  Map
} from "lucide-react";

// Lazy load the 3D globe for performance
const InteractiveGlobe = lazy(() => import("@/components/dashboard/InteractiveGlobe"));
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const interests = [
  { id: "culture", label: "Culture & History", icon: Palette },
  { id: "adventure", label: "Adventure", icon: Mountain },
  { id: "food", label: "Food & Dining", icon: UtensilsCrossed },
  { id: "photography", label: "Photography", icon: Camera },
  { id: "nightlife", label: "Nightlife", icon: Music },
  { id: "shopping", label: "Shopping", icon: ShoppingBag },
  { id: "nature", label: "Nature", icon: Compass },
  { id: "relaxation", label: "Relaxation", icon: Heart },
];

const travelStyles = [
  { id: "budget", label: "Budget-Friendly", description: "Maximize experiences, minimize costs" },
  { id: "comfort", label: "Comfortable", description: "Balance of value and comfort" },
  { id: "luxury", label: "Luxury", description: "Premium experiences all the way" },
];

interface DestinationSuggestion {
  name: string;
  tagline: string;
  description: string;
  matchScore: number;
  bestTime: string;
  avgDailyCost: number;
  highlights: string[];
  imageQuery: string;
}

interface DayActivity {
  time: string;
  activity: string;
  description: string;
  location: string;
  duration: string;
  cost: string;
}

interface DayItinerary {
  day: number;
  title: string;
  description: string;
  activities: DayActivity[];
  meals: {
    breakfast: string;
    lunch: string;
    dinner: string;
  };
}

interface TripPlan {
  tripName: string;
  summary: string;
  highlights: string[];
  estimatedBudget: {
    accommodation: number;
    food: number;
    activities: number;
    transportation: number;
    total: number;
  };
  packingList: string[];
  tips: string[];
  dailyItinerary: DayItinerary[];
}

const TripPlanner = () => {
  const [destination, setDestination] = useState("");
  const [duration, setDuration] = useState([5]);
  const [travelers, setTravelers] = useState([2]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [travelStyle, setTravelStyle] = useState("comfort");
  const [loading, setLoading] = useState(false);
  const [tripPlan, setTripPlan] = useState<TripPlan | null>(null);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [showGlobe, setShowGlobe] = useState(true);
  
  // Destination suggestions state
  const [suggestions, setSuggestions] = useState<DestinationSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Globe destinations derived from trip plan
  const globeDestinations = useMemo(() => {
    if (!tripPlan) return [];
    return tripPlan.dailyItinerary.map(day => ({
      day: day.day,
      location: day.activities[0]?.location || destination,
    }));
  }, [tripPlan, destination]);

  const toggleInterest = (id: string) => {
    setSelectedInterests(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  // Fetch destination suggestions when interests or travel style changes
  const fetchSuggestions = async () => {
    if (selectedInterests.length === 0) {
      setSuggestions([]);
      return;
    }

    setLoadingSuggestions(true);
    try {
      const { data, error } = await supabase.functions.invoke('suggest-destinations', {
        body: {
          interests: selectedInterests.map(id => interests.find(i => i.id === id)?.label || id),
          travelStyle,
        }
      });

      if (error) {
        console.error("Error fetching suggestions:", error);
        return;
      }

      if (data?.destinations) {
        setSuggestions(data.destinations);
        setShowSuggestions(true);
      }
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const selectDestination = (dest: DestinationSuggestion) => {
    setDestination(dest.name);
    setShowSuggestions(false);
    toast.success(`Selected ${dest.name}!`);
  };

  const generateTrip = async () => {
    if (!destination.trim()) {
      toast.error("Please enter a destination");
      return;
    }
    if (selectedInterests.length === 0) {
      toast.error("Please select at least one interest");
      return;
    }

    setLoading(true);
    setTripPlan(null);

    try {
      const { data, error } = await supabase.functions.invoke('ai-trip-planner', {
        body: {
          destination,
          duration: duration[0],
          travelers: travelers[0],
          budget: travelStyle === "budget" ? "$50-100/day" : travelStyle === "comfort" ? "$150-300/day" : "$500+/day",
          interests: selectedInterests.map(id => interests.find(i => i.id === id)?.label || id),
          travelStyle: travelStyles.find(s => s.id === travelStyle)?.label || "Comfortable",
        }
      });

      if (error) {
        console.error("Error generating trip:", error);
        toast.error("Failed to generate trip plan");
        return;
      }

      if (data?.tripPlan) {
        setTripPlan(data.tripPlan);
        toast.success("Trip plan generated!");
        setExpandedDay(1);
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 mb-4">
          <Sparkles className="w-4 h-4 text-violet-500" />
          <span className="text-sm font-medium text-violet-600 dark:text-violet-400">AI-Powered</span>
        </div>
        <h1 className="text-4xl font-display font-bold bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
          Trip Planner
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Tell us about your dream trip and our AI will create a personalized day-by-day itinerary just for you
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="border-2 border-dashed border-violet-500/20 bg-gradient-to-br from-violet-500/5 to-purple-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-violet-500" />
                Plan Your Adventure
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Destination */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  Where do you want to go?
                </Label>
                <Input
                  placeholder="e.g., Tokyo, Japan"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="text-lg"
                />
              </div>

              {/* Duration */}
              <div className="space-y-3">
                <Label className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    Trip Duration
                  </span>
                  <Badge variant="secondary" className="text-base font-semibold">
                    {duration[0]} days
                  </Badge>
                </Label>
                <Slider
                  value={duration}
                  onValueChange={setDuration}
                  min={1}
                  max={14}
                  step={1}
                  className="py-2"
                />
              </div>

              {/* Travelers */}
              <div className="space-y-3">
                <Label className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    Number of Travelers
                  </span>
                  <Badge variant="secondary" className="text-base font-semibold">
                    {travelers[0]} {travelers[0] === 1 ? 'person' : 'people'}
                  </Badge>
                </Label>
                <Slider
                  value={travelers}
                  onValueChange={setTravelers}
                  min={1}
                  max={10}
                  step={1}
                  className="py-2"
                />
              </div>

              {/* Travel Style */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" />
                  Travel Style
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {travelStyles.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setTravelStyle(style.id)}
                      className={cn(
                        "p-3 rounded-xl border-2 transition-all duration-300 text-left",
                        travelStyle === style.id
                          ? "border-violet-500 bg-violet-500/10"
                          : "border-border hover:border-violet-500/50"
                      )}
                    >
                      <p className="font-medium text-sm">{style.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{style.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interests */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-primary" />
                  What are you interested in?
                </Label>
                <div className="flex flex-wrap gap-2">
                  {interests.map((interest) => {
                    const Icon = interest.icon;
                    const isSelected = selectedInterests.includes(interest.id);
                    return (
                      <button
                        key={interest.id}
                        onClick={() => toggleInterest(interest.id)}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2 rounded-full border transition-all duration-300",
                          isSelected
                            ? "border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-400"
                            : "border-border hover:border-violet-500/50"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-sm font-medium">{interest.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI Destination Suggestions */}
              {selectedInterests.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500" />
                      Need inspiration?
                    </Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={fetchSuggestions}
                      disabled={loadingSuggestions}
                      className="border-amber-500/30 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    >
                      {loadingSuggestions ? (
                        <>
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Finding...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3 mr-1" />
                          Get AI Suggestions
                        </>
                      )}
                    </Button>
                  </div>
                  
                  <AnimatePresence>
                    {showSuggestions && suggestions.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-2"
                      >
                        <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                          {suggestions.map((dest, idx) => (
                            <motion.button
                              key={dest.name}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              onClick={() => selectDestination(dest)}
                              className={cn(
                                "p-3 rounded-xl border text-left transition-all duration-300 hover:scale-[1.02]",
                                destination === dest.name
                                  ? "border-amber-500 bg-amber-500/10"
                                  : "border-border hover:border-amber-500/50 hover:bg-amber-500/5"
                              )}
                            >
                              <div className="flex items-start justify-between gap-1 mb-1">
                                <p className="font-medium text-sm line-clamp-1">{dest.name}</p>
                                <Badge variant="secondary" className="text-[10px] shrink-0 bg-green-500/10 text-green-600">
                                  {dest.matchScore}%
                                </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground line-clamp-1 mb-1.5">{dest.tagline}</p>
                              <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                <span className="flex items-center gap-0.5">
                                  <DollarSign className="w-3 h-3" />
                                  ${dest.avgDailyCost}/day
                                </span>
                                <span className="flex items-center gap-0.5">
                                  <Calendar className="w-3 h-3" />
                                  {dest.bestTime}
                                </span>
                              </div>
                            </motion.button>
                          ))}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowSuggestions(false)}
                          className="w-full text-xs text-muted-foreground"
                        >
                          Hide suggestions
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Generate Button */}
              <Button
                onClick={generateTrip}
                disabled={loading}
                className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 shadow-lg shadow-violet-500/25"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating Your Trip...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Trip Plan
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Results Preview */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          <AnimatePresence mode="wait">
            {loading && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center h-96 gap-4"
              >
                <div className="relative">
                  <div className="w-20 h-20 rounded-full border-4 border-violet-500/30 border-t-violet-500 animate-spin" />
                  <Plane className="w-8 h-8 text-violet-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <div className="text-center">
                  <p className="text-lg font-medium text-foreground">Creating your perfect trip</p>
                  <p className="text-sm text-muted-foreground">Our AI is planning an amazing adventure...</p>
                </div>
              </motion.div>
            )}

            {!loading && !tripPlan && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center h-96 gap-4 text-center"
              >
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center">
                  <Compass className="w-12 h-12 text-violet-500" />
                </div>
                <div>
                  <p className="text-lg font-medium text-foreground">Your Trip Awaits</p>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Fill in your preferences and let AI create the perfect itinerary
                  </p>
                </div>
              </motion.div>
            )}

            {tripPlan && (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Trip Header */}
                <Card className="overflow-hidden">
                  <div className="h-32 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 relative">
                    <div className="absolute inset-0 bg-black/20" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <h2 className="text-2xl font-bold text-white">{tripPlan.tripName}</h2>
                      <p className="text-white/80 text-sm">{destination} • {duration[0]} days</p>
                    </div>
                  </div>
                  <CardContent className="pt-4">
                    <p className="text-muted-foreground">{tripPlan.summary}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {tripPlan.highlights.map((highlight, i) => (
                        <Badge key={i} variant="secondary" className="bg-violet-500/10 text-violet-600">
                          {highlight}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Budget Overview */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-green-500" />
                      Estimated Budget
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {[
                        { label: "Stay", value: tripPlan.estimatedBudget.accommodation, icon: Hotel },
                        { label: "Food", value: tripPlan.estimatedBudget.food, icon: UtensilsCrossed },
                        { label: "Activities", value: tripPlan.estimatedBudget.activities, icon: Camera },
                        { label: "Transport", value: tripPlan.estimatedBudget.transportation, icon: Plane },
                      ].map((item) => (
                        <div key={item.label} className="p-2 rounded-lg bg-muted/50">
                          <item.icon className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
                          <p className="text-xs text-muted-foreground">{item.label}</p>
                          <p className="font-semibold">${item.value}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 pt-3 border-t flex justify-between items-center">
                      <span className="font-medium">Total Estimated</span>
                      <span className="text-xl font-bold text-green-600">${tripPlan.estimatedBudget.total}</span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Interactive 3D Globe Map */}
      {tripPlan && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold flex items-center gap-2">
              <Globe2 className="w-6 h-6 text-violet-500" />
              Interactive Journey Map
            </h3>
            <button
              onClick={() => setShowGlobe(!showGlobe)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 transition-colors text-sm font-medium text-violet-600 dark:text-violet-400"
            >
              {showGlobe ? (
                <>
                  <Map className="w-4 h-4" />
                  Hide Globe
                </>
              ) : (
                <>
                  <Globe2 className="w-4 h-4" />
                  Show Globe
                </>
              )}
            </button>
          </div>
          
          <AnimatePresence>
            {showGlobe && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 500 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="overflow-hidden rounded-2xl border-2 border-violet-500/20 shadow-2xl shadow-violet-500/10"
              >
                <Suspense 
                  fallback={
                    <div className="w-full h-[500px] flex items-center justify-center bg-gradient-to-b from-slate-900 to-violet-950 rounded-xl">
                      <div className="text-center">
                        <Loader2 className="w-10 h-10 text-violet-500 animate-spin mx-auto mb-3" />
                        <p className="text-violet-300 text-sm">Loading 3D Globe...</p>
                      </div>
                    </div>
                  }
                >
                  <InteractiveGlobe
                    destinations={globeDestinations}
                    activeDay={expandedDay}
                    onDaySelect={setExpandedDay}
                  />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Globe Tips */}
          {showGlobe && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center gap-6 text-xs text-muted-foreground"
            >
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
                Click markers to jump to that day
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-gradient-to-r from-violet-500 to-pink-500 rounded" />
                Animated flight paths show your journey
              </span>
            </motion.div>
          )}
        </motion.div>
      )}

      {/* Daily Itinerary */}
      {tripPlan && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4"
        >
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="w-6 h-6 text-violet-500" />
            Day-by-Day Itinerary
          </h3>
          
          <div className="space-y-3">
            {tripPlan.dailyItinerary.map((day) => (
              <Card key={day.day} className="overflow-hidden">
                <button
                  onClick={() => setExpandedDay(expandedDay === day.day ? null : day.day)}
                  className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white font-bold">
                      {day.day}
                    </div>
                    <div className="text-left">
                      <h4 className="font-semibold">{day.title}</h4>
                      <p className="text-sm text-muted-foreground">{day.description}</p>
                    </div>
                  </div>
                  {expandedDay === day.day ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
                
                <AnimatePresence>
                  {expandedDay === day.day && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0 space-y-4">
                        {/* Activities Timeline */}
                        <div className="space-y-3">
                          {day.activities.map((activity, idx) => (
                            <div key={idx} className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <div className="w-8 h-8 rounded-full bg-violet-500/10 flex items-center justify-center">
                                  <Clock className="w-4 h-4 text-violet-500" />
                                </div>
                                {idx < day.activities.length - 1 && (
                                  <div className="w-0.5 h-full bg-violet-500/20 my-1" />
                                )}
                              </div>
                              <div className="flex-1 pb-4">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-xs font-medium text-violet-600">{activity.time}</span>
                                  <span className="text-xs text-muted-foreground">{activity.duration}</span>
                                </div>
                                <h5 className="font-semibold">{activity.activity}</h5>
                                <p className="text-sm text-muted-foreground">{activity.description}</p>
                                <div className="flex items-center gap-4 mt-2 text-xs">
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    {activity.location}
                                  </span>
                                  <span className="flex items-center gap-1 text-green-600">
                                    <DollarSign className="w-3 h-3" />
                                    {activity.cost}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Meals */}
                        <div className="grid grid-cols-3 gap-2 pt-3 border-t">
                          {[
                            { label: "Breakfast", value: day.meals.breakfast },
                            { label: "Lunch", value: day.meals.lunch },
                            { label: "Dinner", value: day.meals.dinner },
                          ].map((meal) => (
                            <div key={meal.label} className="p-2 rounded-lg bg-orange-500/10">
                              <p className="text-xs font-medium text-orange-600">{meal.label}</p>
                              <p className="text-sm">{meal.value}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            ))}
          </div>
        </motion.div>
      )}

      {/* Packing List & Tips */}
      {tripPlan && (
        <div className="grid md:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Luggage className="w-5 h-5 text-blue-500" />
                  Packing List
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {tripPlan.packingList.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-500" />
                  Travel Tips
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {tripPlan.tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="w-5 h-5 rounded-full bg-yellow-500/10 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-yellow-600">{i + 1}</span>
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default TripPlanner;
