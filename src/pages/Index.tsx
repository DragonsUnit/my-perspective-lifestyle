import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { MapPin, Star, ArrowRight, Plane, ChevronDown, Globe, Users, Shield, Play, Quote, ChevronLeft, ChevronRight, Menu, X, Clock, Heart, Share2, Wifi, Coffee, Car, CalendarIcon, Minus, Plus, Check, Utensils, Sparkles, User, Mic, Send, Compass, Eye, Brain, Volume2, WifiOff, Map, MessageCircle, Zap, Search, TrendingUp, Award, Building2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PageTransition } from "@/components/PageTransition";
import { useRef, useState, useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import HeroScene3D from "@/components/3d/HeroScene3D";
import { WhyAeroSection } from "@/components/aero/WhyAeroSection";
import { useCurrency } from "@/contexts/CurrencyContext";

const fadeInUp = {
  initial: { opacity: 0, y: 60 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.1
    }
  }
};

const scaleIn = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
};

// Hero background scenes that rotate
const heroScenes = [
  {
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=80",
    label: "Serene Beaches",
  },
  {
    image: "https://images.unsplash.com/photo-1514565131-fce0801e5785?w=1920&q=80",
    label: "Sunset Cityscapes",
  },
  {
    image: "https://images.unsplash.com/photo-1500259571355-332da5cb07aa?w=1920&q=80",
    label: "Hidden Coastal Coves",
  },
  {
    image: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920&q=80",
    label: "Mountain Retreats",
  },
];

const destinations = [
  {
    id: 1,
    name: "Bali, Indonesia",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
    rating: 4.9,
    price: "From $899",
    tag: "Tropical Paradise",
    color: "from-primary to-accent",
    mood: "Calm & Spiritual",
    description: "Experience the magic of Bali with its stunning temples, lush rice terraces, and world-class beaches.",
    duration: "7 Days",
    groupSize: "2-12 people",
    amenities: ["Free WiFi", "Breakfast", "Airport Transfer"],
    highlights: ["Ubud Rice Terraces", "Tanah Lot Temple", "Seminyak Beach", "Mount Batur Sunrise"],
    reviews: [
      { name: "Anna M.", rating: 5, comment: "Aero found hidden spots I never would have discovered alone!" },
      { name: "John D.", rating: 5, comment: "The companion adapted to my mood perfectly. Best trip ever." },
      { name: "Sophie L.", rating: 4, comment: "Voice guidance while exploring temples was magical." }
    ]
  },
  {
    id: 2,
    name: "Swiss Alps",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80",
    rating: 4.8,
    price: "From $1,299",
    tag: "Mountain Adventure",
    color: "from-accent to-primary",
    mood: "Adventurous",
    description: "Discover breathtaking Swiss Alps with pristine peaks, charming villages, and world-renowned slopes.",
    duration: "5 Days",
    groupSize: "4-10 people",
    amenities: ["Ski Equipment", "Mountain Guide", "Luxury Lodge"],
    highlights: ["Matterhorn Views", "Zermatt Village", "Glacier Express", "Alpine Hiking"],
    reviews: [
      { name: "Michael R.", rating: 5, comment: "Aero suggested the perfect hidden trail based on my energy!" },
      { name: "Emma W.", rating: 5, comment: "Offline voice guidance was a lifesaver in the mountains." },
      { name: "David K.", rating: 4, comment: "The companion remembered my preferences from last trip." }
    ]
  },
  {
    id: 3,
    name: "Santorini, Greece",
    image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800&q=80",
    rating: 4.9,
    price: "From $1,099",
    tag: "Island Escape",
    color: "from-secondary to-accent",
    mood: "Romantic",
    description: "Immerse yourself in iconic blue domes and stunning sunsets. Experience Greek hospitality at its finest.",
    duration: "6 Days",
    groupSize: "2-8 people",
    amenities: ["Wine Tasting", "Sunset Cruise", "Private Villa"],
    highlights: ["Oia Sunset", "Caldera Views", "Black Sand Beaches", "Ancient Akrotiri"],
    reviews: [
      { name: "Lisa P.", rating: 5, comment: "Aero found us a secret beach with zero tourists!" },
      { name: "Mark T.", rating: 5, comment: "The mood-based itinerary was perfect for our honeymoon." },
      { name: "Rachel G.", rating: 5, comment: "Voice narration about history made every ruin come alive." }
    ]
  },
  {
    id: 4,
    name: "Kyoto, Japan",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&q=80",
    rating: 4.7,
    price: "From $1,199",
    tag: "Cultural Journey",
    color: "from-primary to-secondary",
    mood: "Mindful",
    description: "Explore ancient traditions and serene gardens in Kyoto. A mindful journey through Japanese culture.",
    duration: "8 Days",
    groupSize: "2-15 people",
    amenities: ["JR Pass", "Tea Ceremony", "Local Guide"],
    highlights: ["Fushimi Inari", "Bamboo Grove", "Kinkaku-ji", "Geisha District"],
    reviews: [
      { name: "Chris H.", rating: 5, comment: "Aero adapted my itinerary when I felt tired. So thoughtful!" },
      { name: "Amy S.", rating: 4, comment: "Hidden gem ramen shops the companion found were incredible." },
      { name: "Tom B.", rating: 5, comment: "Like having a friend who knows every secret spot." }
    ]
  }
];

const companionFeatures = [
  {
    icon: Brain,
    title: "Real-Time Mood Adaptation",
    description: "Your companion senses when you need calm or adventure and adapts your itinerary in real-time.",
    detail: "Uses check-ins and activity patterns to suggest the perfect next experience."
  },
  {
    icon: WifiOff,
    title: "Offline Voice Guidance",
    description: "Full voice narration and navigation even without internet. Your companion never leaves you stranded.",
    detail: "Pre-cached routes, stories, and maps for seamless offline exploration."
  },
  {
    icon: TrendingUp,
    title: "Learns Across Trips",
    description: "Gets smarter with every journey. Your companion remembers what you love and surprises you with better picks.",
    detail: "Preference learning engine that evolves your travel profile over time."
  },
  {
    icon: Search,
    title: "Hidden Gems Discovery",
    description: "Skip tourist traps. Your companion surfaces authentic local spots verified by real travelers.",
    detail: "AI-curated recommendations scored for authenticity and crowd levels."
  },
];

const howItWorks = [
  {
    step: "01",
    title: "Tell Aero Your Vibe",
    description: "Type or speak your travel mood — 'relaxed beach escape' or 'cultural deep dive' — and watch your personalized preview come alive.",
    icon: Mic,
  },
  {
    step: "02",
    title: "Get a Mood-Matched Plan",
    description: "Aero builds a living itinerary that adapts to how you feel. Tired? It shifts to calm spots. Energized? It unlocks hidden adventures.",
    icon: Compass,
  },
  {
    step: "03",
    title: "Explore with Voice Guidance",
    description: "Walk through destinations with real-time voice narration, AR markers on hidden gems, and offline maps that never let you down.",
    icon: Volume2,
  },
  {
    step: "04",
    title: "Relive & Share Memories",
    description: "Every moment is captured and organized. Revisit trips with AI-curated highlights, mood journals, and shareable travel stories.",
    icon: Heart,
  },
];

const testimonials = [
  {
    id: 1,
    name: "Sarah Johnson",
    role: "Solo Explorer",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80",
    content: "Aero felt like having a friend who already knew the city. It found me a quiet rooftop café with the best sunset view — no guidebook ever mentioned it.",
    rating: 5,
    location: "Bali, Indonesia",
    vibe: "Calm & Reflective"
  },
  {
    id: 2,
    name: "Michael Chen",
    role: "Travel Photographer",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&q=80",
    content: "The offline voice guidance saved me in the Swiss mountains. No signal, but Aero narrated every trail and adapted when I was too tired for the summit.",
    rating: 5,
    location: "Swiss Alps",
    vibe: "Adventurous"
  },
  {
    id: 3,
    name: "Emma Williams",
    role: "Digital Nomad",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&q=80",
    content: "I said 'Hey Aero, show me hidden gems here' and it pulled up an incredible local market. That's when I knew this was different from any travel app.",
    rating: 5,
    location: "Kyoto, Japan",
    vibe: "Curious"
  },
  {
    id: 4,
    name: "David & Priya Sharma",
    role: "Couple Travelers",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&q=80",
    content: "Our honeymoon itinerary adapted to our mood every day. When we wanted romance, Aero found secluded spots. When we wanted adventure, it knew.",
    rating: 5,
    location: "Santorini, Greece",
    vibe: "Romantic"
  },
  {
    id: 5,
    name: "Lisa Martinez",
    role: "Wellness Traveler",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&q=80",
    content: "By my third trip with Aero, it already knew I loved morning yoga spots near water. It's the only travel companion that actually learns who I am.",
    rating: 5,
    location: "Maldives",
    vibe: "Mindful"
  }
];

const partnerBenefits = [
  { icon: Eye, title: "Visibility to Travelers", description: "Your experiences reach mood-matched travelers actively searching." },
  { icon: Zap, title: "AI Media Studio", description: "Create stunning promotional content with AI-powered tools." },
  { icon: TrendingUp, title: "Smart Analytics", description: "Understand traveler preferences and optimize offerings." },
  { icon: Award, title: "Verified Badge", description: "Build trust with authenticity verification and reviews." },
];

const Index = () => {
  const heroRef = useRef(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { currency, convert } = useCurrency();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });
  
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentScene, setCurrentScene] = useState(0);
  const [vibeInput, setVibeInput] = useState("");
  const [showVibePreview, setShowVibePreview] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Testimonials Carousel
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true, 
    align: "start",
    skipSnaps: false,
    containScroll: "trimSnaps"
  });
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Destination modal state
  const [selectedDestination, setSelectedDestination] = useState<typeof destinations[0] | null>(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingEmail, setBookingEmail] = useState("");
  const [bookingName, setBookingName] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [travelDate, setTravelDate] = useState<Date>();
  const [returnDate, setReturnDate] = useState<Date>();
  const [travelers, setTravelers] = useState({ adults: 2, children: 0 });
  const [extras, setExtras] = useState<string[]>([]);

  const extraOptions = [
    { id: "airport", label: "Airport Transfer", price: 50, icon: Car },
    { id: "insurance", label: "Travel Insurance", price: 35, icon: Shield },
    { id: "meals", label: "All Meals Included", price: 120, icon: Utensils },
    { id: "premium", label: "Premium Experience", price: 200, icon: Sparkles },
  ];

  const toggleExtra = (id: string) => {
    setExtras(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]);
  };

  const handleOpenModal = (destination: typeof destinations[0]) => {
    setSelectedDestination(destination);
    setShowBookingForm(false);
    setBookingEmail(user?.email || "");
  };

  const calculateTotal = () => {
    if (!selectedDestination) return 0;
    const basePrice = parseInt(selectedDestination.price.replace(/[^0-9]/g, ''));
    const travelerCount = travelers.adults + travelers.children;
    const extrasTotal = extras.reduce((sum, id) => {
      const extra = extraOptions.find(e => e.id === id);
      return sum + (extra?.price || 0);
    }, 0);
    return (basePrice * travelerCount) + extrasTotal;
  };

  const handleConfirmBooking = async () => {
    if (!selectedDestination || !travelDate || !returnDate || !bookingEmail) {
      toast({ title: "Missing Information", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    setBookingLoading(true);
    try {
      const totalPrice = calculateTotal(); // in USD (destination.price is USD)
      const extraLabels = extras.map(id => extraOptions.find(e => e.id === id)?.label || id);
      const displayCurrency = currency || "USD";
      const displayTotal = Math.round(convert(totalPrice, "USD") * 100) / 100;
      const cancellationPolicy = { free_until_hours: 48, partial_refund_until_hours: 24, partial_refund_percent: 50, non_refundable_after_hours: 0 };
      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .insert({
          user_id: user?.id || null,
          destination_name: selectedDestination.name,
          destination_image: selectedDestination.image,
          travel_date: format(travelDate, "yyyy-MM-dd"),
          return_date: format(returnDate, "yyyy-MM-dd"),
          adults: travelers.adults,
          children: travelers.children,
          extras: extraLabels,
          total_price: displayTotal,
          currency: displayCurrency,
          email: bookingEmail,
          customer_name: bookingName || null,
          customer_phone: bookingPhone || null,
          cancellation_policy: cancellationPolicy,
          status: "confirmed",
        })
        .select()
        .single();
      if (bookingError) throw bookingError;
      supabase.functions.invoke("send-booking-confirmation", {
        body: {
          email: bookingEmail, phone: bookingPhone || null, customerName: bookingName,
          destinationName: selectedDestination.name,
          travelDate: format(travelDate, "MMM d, yyyy"),
          returnDate: format(returnDate, "MMM d, yyyy"),
          adults: travelers.adults, children: travelers.children,
          extras: extraLabels,
          totalPrice: displayTotal, currency: displayCurrency,
          bookingId: booking.id, cancellationPolicy,
        },
      }).catch((e) => console.error("email send failed", e));
      setSelectedDestination(null);
      setShowBookingForm(false);
      setTravelDate(undefined);
      setReturnDate(undefined);
      setTravelers({ adults: 2, children: 0 });
      setExtras([]);
      setBookingEmail("");
      setBookingName("");
      setBookingPhone("");
      navigate(`/booking/${booking.id}`);
    } catch (error: any) {
      toast({ title: "Booking Failed", description: error.message || "Something went wrong.", variant: "destructive" });
    } finally {
      setBookingLoading(false);
    }
  };


  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    const autoplay = setInterval(() => {
      emblaApi.canScrollNext() ? emblaApi.scrollNext() : emblaApi.scrollTo(0);
    }, 5000);
    return () => { clearInterval(autoplay); emblaApi.off("select", onSelect); };
  }, [emblaApi, onSelect]);

  // Hero scene rotation
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentScene(prev => (prev + 1) % heroScenes.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Voice input for vibe
  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      toast({ title: "Not supported", description: "Voice input not available in this browser." });
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (e: any) => {
      setVibeInput(e.results[0][0].transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleVibeSubmit = () => {
    if (vibeInput.trim()) setShowVibePreview(true);
  };

  // Generate a mock mood itinerary based on vibe input
  const getVibeMatch = () => {
    const lower = vibeInput.toLowerCase();
    if (lower.includes("beach") || lower.includes("relax") || lower.includes("calm")) return destinations[0];
    if (lower.includes("adventure") || lower.includes("mountain") || lower.includes("hike")) return destinations[1];
    if (lower.includes("romantic") || lower.includes("sunset") || lower.includes("couple")) return destinations[2];
    return destinations[3];
  };

  return (
    <PageTransition>
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navigation */}
      <motion.nav 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="fixed top-4 left-0 right-0 z-50 flex justify-center px-4"
      >
        <motion.div 
          className="flex items-center justify-between gap-2 px-4 py-3 rounded-full glass-strong shadow-elevated w-full max-w-4xl"
        >
          <Link to="/" className="flex items-center gap-2 group">
            <motion.div 
              whileHover={{ rotate: 360, scale: 1.1 }}
              transition={{ duration: 0.6, type: "spring" }}
              className="w-9 h-9 md:w-10 md:h-10 rounded-xl gradient-primary flex items-center justify-center shadow-glow"
            >
              <img src={import.meta.env.VITE_PUBLIC_URL ? `${import.meta.env.VITE_PUBLIC_URL}/assets/logo.png` : '/assets/logo.png'} alt="Aero" className="w-5 h-5 md:w-6 md:h-6" />
            </motion.div>
            <span className="font-display font-bold text-base md:text-lg text-foreground group-hover:text-primary transition-colors duration-300">Aero</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-1">
            {[
              { label: "Home", href: "#" },
              { label: "How It Works", href: "#how-it-works" },
              { label: "Destinations", href: "#destinations" },
              { label: "Partners", href: "#partners" },
            ].map((item, index) => (
              <motion.a 
                key={item.label}
                href={item.href}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                whileHover={{ y: -3 }}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-primary transition-all duration-300 relative group"
              >
                {item.label}
                <motion.span 
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-primary rounded-full"
                  initial={{ width: 0 }}
                  whileHover={{ width: "50%" }}
                  transition={{ duration: 0.3 }}
                />
              </motion.a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard">
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="hidden sm:flex items-center gap-2 px-5 py-2 rounded-full gradient-warm text-secondary-foreground text-sm font-bold shadow-glow-secondary"
                >
                  <User className="w-4 h-4" />
                  Dashboard
                </motion.button>
              </Link>
            ) : (
              <Link to="/auth">
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="hidden sm:block px-5 py-2 rounded-full gradient-warm text-secondary-foreground text-sm font-bold shadow-glow-secondary"
                >
                  Get Started
                </motion.button>
              </Link>
            )}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden w-10 h-10 rounded-full glass flex items-center justify-center text-foreground"
            >
              <AnimatePresence mode="wait">
                {isMobileMenuOpen ? (
                  <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                    <X className="w-5 h-5" />
                  </motion.div>
                ) : (
                  <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                    <Menu className="w-5 h-5" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </motion.div>
      </motion.nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed top-0 right-0 h-full w-72 glass-strong shadow-elevated z-50 md:hidden p-6 pt-24"
            >
              <nav className="flex flex-col gap-2">
                {["Home", "How It Works", "Destinations", "Partners"].map((item, index) => (
                  <motion.a
                    key={item}
                    href={item === "Destinations" ? "#destinations" : item === "How It Works" ? "#how-it-works" : item === "Partners" ? "#partners" : "#"}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + index * 0.05 }}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="px-4 py-3 rounded-xl text-foreground font-medium hover:bg-primary/10 hover:text-primary transition-all"
                  >
                    {item}
                  </motion.a>
                ))}
                <Link to="/auth" onClick={() => setIsMobileMenuOpen(false)}>
                  <motion.button
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.35 }}
                    className="mt-4 w-full px-5 py-3 rounded-full gradient-warm text-secondary-foreground font-bold shadow-glow-secondary"
                  >
                    Create My Free Profile
                  </motion.button>
                </Link>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ═══════════════ HERO SECTION ═══════════════ */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* 3D Animated Background */}
        <HeroScene3D variant="hero" />
        
        {/* Rotating Background Images */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScene}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <img
              src={heroScenes[currentScene].image}
              alt={heroScenes[currentScene].label}
              className="w-full h-full object-cover opacity-60"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-background/70 via-transparent to-background/40" />
          </motion.div>
        </AnimatePresence>

        {/* Scene indicators */}
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {heroScenes.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentScene(i)}
              className={`h-1.5 rounded-full transition-all duration-500 ${i === currentScene ? "w-8 bg-secondary" : "w-2 bg-foreground/30"}`}
            />
          ))}
        </div>

        <motion.div 
          style={{ opacity: heroOpacity }}
          className="relative z-10 max-w-5xl mx-auto text-center px-6 pt-20"
        >
          <motion.div initial="initial" animate="animate" variants={staggerContainer}>
            <motion.div 
              variants={fadeInUp}
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full glass border-primary/30 mb-8"
            >
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span className="text-sm font-semibold text-foreground">Your Private AI Travel Companion</span>
            </motion.div>

            <motion.h1 
              variants={fadeInUp}
              className="font-display font-extrabold text-4xl md:text-6xl lg:text-7xl leading-[1.08] mb-6"
            >
              <span className="block">Adapts to Your Mood.</span>
              <span className="block">Discovers <span className="text-gradient">Hidden Magic.</span></span>
              <span className="block text-muted-foreground text-3xl md:text-4xl lg:text-5xl font-bold mt-2">
                Remembers Every Moment.
              </span>
            </motion.h1>

            <motion.p 
              variants={fadeInUp}
              className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              Voice-guided, offline-ready travel plans that feel like a friend traveling with you. 
              Aero learns your preferences, finds authentic hidden gems, and adapts in real-time.
            </motion.p>

            {/* Vibe Input */}
            <motion.div
              variants={fadeInUp}
              className="max-w-xl mx-auto mb-10"
            >
              <div className="relative flex items-center glass-strong rounded-full p-1.5 shadow-elevated">
                <input
                  type="text"
                  placeholder='Try "relaxed beach escape from Colombo"'
                  value={vibeInput}
                  onChange={(e) => setVibeInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleVibeSubmit()}
                  className="flex-1 bg-transparent px-5 py-3 text-foreground placeholder:text-muted-foreground/60 focus:outline-none text-sm md:text-base"
                />
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleVoiceInput}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors mr-1 ${isListening ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-primary"}`}
                >
                  <Mic className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleVibeSubmit}
                  className="px-6 py-3 rounded-full gradient-primary text-primary-foreground font-bold text-sm shadow-glow"
                >
                  <span className="hidden sm:inline">Preview My Trip</span>
                  <Send className="w-4 h-4 sm:hidden" />
                </motion.button>
              </div>
              <p className="text-xs text-muted-foreground/60 mt-2">Speak or type your travel vibe to see a personalized preview</p>
            </motion.div>

            {/* CTA */}
            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <motion.button 
                  whileHover={{ scale: 1.05, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-10 py-4 rounded-full gradient-warm text-secondary-foreground font-bold text-lg shadow-glow-secondary flex items-center justify-center gap-2 group"
                >
                  Create My Free Companion Profile
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            className="absolute bottom-10 left-1/2 -translate-x-1/2"
          >
            <motion.div 
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="flex flex-col items-center gap-2 text-muted-foreground"
            >
              <span className="text-xs font-medium">Discover more</span>
              <ChevronDown className="w-5 h-5" />
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* ═══════════════ HOW THE COMPANION WORKS ═══════════════ */}
      <section id="how-it-works" className="py-24 md:py-32 px-6 relative">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="max-w-6xl mx-auto relative">
          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="text-center mb-16"
          >
            <motion.span variants={fadeInUp} className="inline-block px-5 py-2 rounded-full gradient-warm text-secondary-foreground text-sm font-bold mb-6">
              How It Works
            </motion.span>
            <motion.h2 variants={fadeInUp} className="font-display font-bold text-3xl md:text-5xl mb-4">
              Meet Your <span className="text-gradient">AI Travel Companion</span>
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Four steps to a travel experience that understands you.
            </motion.p>
          </motion.div>

          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-50px" }} variants={staggerContainer}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {howItWorks.map((item, i) => (
              <motion.div
                key={i}
                variants={fadeInUp}
                whileHover={{ y: -8 }}
                className="relative group"
              >
                <div className="p-6 rounded-3xl bg-card border border-border hover:border-primary/40 transition-all duration-500 h-full hover:shadow-glow">
                  <div className="text-5xl font-display font-black text-primary/10 mb-4">{item.step}</div>
                  <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center mb-4 shadow-glow group-hover:scale-110 transition-transform">
                    <item.icon className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <h3 className="font-display font-bold text-lg mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </div>
                {i < 3 && (
                  <div className="hidden lg:block absolute top-1/2 -right-3 text-primary/20">
                    <ArrowRight className="w-6 h-6" />
                  </div>
                )}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ COMPANION FEATURES ═══════════════ */}
      <section className="py-24 md:py-32 px-6 relative overflow-hidden">
        <div className="blob blob-primary w-[500px] h-[500px] top-0 -right-40 opacity-40" />
        <div className="blob blob-secondary w-[400px] h-[400px] bottom-0 -left-40 opacity-40" />
        
        <div className="max-w-6xl mx-auto relative">
          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="grid lg:grid-cols-2 gap-16 items-center"
          >
            <div>
              <motion.span variants={fadeInUp} className="inline-block px-5 py-2 rounded-full glass border-primary/30 text-primary text-sm font-bold mb-6">
                Why Aero Is Different
              </motion.span>
              <motion.h2 variants={fadeInUp} className="font-display font-bold text-3xl md:text-5xl mb-6">
                Not a Search Engine. <span className="text-gradient">A Companion.</span>
              </motion.h2>
              <motion.p variants={fadeInUp} className="text-muted-foreground text-lg mb-10 leading-relaxed">
                Traditional travel apps give you lists. Aero gives you a friend — one that knows when you're tired, 
                finds the café locals love, and adapts your day on the fly.
              </motion.p>
              <motion.div variants={staggerContainer} className="space-y-6">
                {companionFeatures.map((feature, i) => (
                  <motion.div 
                    key={i}
                    variants={fadeInUp}
                    whileHover={{ x: 8 }}
                    className="flex gap-4 group cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center flex-shrink-0 shadow-glow group-hover:scale-110 transition-transform">
                      <feature.icon className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base mb-1">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>

            <motion.div
              variants={scaleIn}
              className="relative"
            >
              <div className="relative rounded-3xl overflow-hidden shadow-elevated">
                <img 
                  src="https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80" 
                  alt="Traveler exploring hidden gems"
                  className="w-full h-[500px] object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="glass-strong rounded-2xl p-4"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-full gradient-warm flex items-center justify-center">
                        <Volume2 className="w-4 h-4 text-secondary-foreground" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">Aero says:</p>
                        <p className="text-xs text-muted-foreground">"You seem relaxed today. There's a hidden waterfall 10 min from here..."</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold">🧘 Calm Mode</span>
                      <span className="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary text-[10px] font-semibold">📍 Hidden Gem</span>
                      <span className="px-2 py-0.5 rounded-full bg-accent/15 text-accent text-[10px] font-semibold">🔇 Offline Ready</span>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ VOICE-FIRST PREVIEW ═══════════════ */}
      <section className="py-24 md:py-32 px-6 relative">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="relative gradient-hero rounded-[2.5rem] p-8 md:p-16 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-60 h-60 bg-white/5 rounded-full blur-3xl" />
            
            <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <motion.h2 variants={fadeInUp} className="font-display font-bold text-3xl md:text-5xl text-white mb-6">
                  Voice-First Travel
                </motion.h2>
                <motion.p variants={fadeInUp} className="text-white/80 text-lg mb-8 leading-relaxed">
                  Just speak. "Hey Aero, start AR preview" or "Show me hidden gems nearby." 
                  Your companion listens, understands your mood, and responds with real guidance.
                </motion.p>
                <motion.div variants={fadeInUp} className="space-y-4">
                  {[
                    { cmd: '"Hey Aero, find me a quiet café"', response: "Found 3 hidden cafés nearby. The closest has a rooftop garden..." },
                    { cmd: '"I\'m feeling tired today"', response: "Switching to relaxed mode. Here's a gentle walking route with rest stops..." },
                    { cmd: '"Tell me about this temple"', response: "This is Pura Luhur, built in 1292. The carvings depict..." },
                  ].map((item, i) => (
                    <motion.div
                      key={i}
                      variants={fadeInUp}
                      className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10"
                    >
                      <p className="text-white/90 text-sm font-semibold mb-1 flex items-center gap-2">
                        <Mic className="w-3.5 h-3.5 text-secondary" />
                        {item.cmd}
                      </p>
                      <p className="text-white/60 text-sm">{item.response}</p>
                    </motion.div>
                  ))}
                </motion.div>
              </div>
              <motion.div variants={scaleIn} className="flex justify-center">
                <div className="relative">
                  <div className="w-56 h-56 md:w-72 md:h-72 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/20">
                    <div className="w-40 h-40 md:w-52 md:h-52 rounded-full bg-white/10 flex items-center justify-center border border-white/15">
                      <motion.div
                        animate={{ scale: [1, 1.1, 1], opacity: [0.8, 1, 0.8] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/20"
                      >
                        <Volume2 className="w-10 h-10 md:w-14 md:h-14 text-white" />
                      </motion.div>
                    </div>
                  </div>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0"
                  >
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 w-4 h-4 rounded-full bg-secondary" />
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-2 w-3 h-3 rounded-full bg-white/40" />
                    <div className="absolute top-1/2 left-0 -translate-y-1/2 -translate-x-2 w-3 h-3 rounded-full bg-white/30" />
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ DESTINATIONS ═══════════════ */}
      <section id="destinations" className="py-24 md:py-32 px-6 relative">
        <div className="max-w-7xl mx-auto relative">
          <motion.div 
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="text-center mb-16"
          >
            <motion.span variants={fadeInUp} className="inline-block px-5 py-2 rounded-full gradient-warm text-secondary-foreground text-sm font-bold mb-6">
              Mood-Matched Destinations
            </motion.span>
            <motion.h2 variants={fadeInUp} className="font-display font-bold text-3xl md:text-5xl mb-4">
              Where <span className="text-gradient">Your Mood</span> Takes You
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Each destination comes alive with your companion. Hidden gems, local stories, and experiences matched to how you feel.
            </motion.p>
          </motion.div>

          <motion.div 
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-50px" }} variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {destinations.map((destination) => (
              <motion.div
                key={destination.id}
                variants={scaleIn}
                whileHover={{ y: -12 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="group cursor-pointer"
                onClick={() => handleOpenModal(destination)}
              >
                <div className="relative rounded-3xl overflow-hidden bg-card shadow-elevated hover:shadow-glow transition-all duration-500">
                  <div className="relative h-72 overflow-hidden">
                    <img 
                      src={destination.image} 
                      alt={destination.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className={`absolute top-4 left-4 px-3 py-1 rounded-full bg-gradient-to-r ${destination.color} text-white text-xs font-bold`}>
                      {destination.tag}
                    </div>
                    <div className="absolute top-4 right-4 px-3 py-1 rounded-full glass text-white text-[10px] font-semibold border border-white/20">
                      {destination.mood}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="font-display font-bold text-xl text-white mb-1">{destination.name}</h3>
                      <div className="flex items-center justify-between">
                        <span className="text-white/90 font-semibold text-sm">{destination.price}</span>
                        <div className="flex items-center gap-1 text-white">
                          <Star className="w-3.5 h-3.5 fill-secondary text-secondary" />
                          <span className="text-sm font-medium">{destination.rating}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="text-center mt-12"
          >
            <Link to="/services">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="inline-flex items-center gap-3 px-8 py-4 rounded-full glass text-primary font-bold text-base border-2 border-primary/30 hover:border-primary transition-all group"
              >
                Explore All Destinations
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ TESTIMONIALS ═══════════════ */}
      <section className="py-24 md:py-32 px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative">
          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="text-center mb-16"
          >
            <motion.span variants={fadeInUp} className="inline-block px-5 py-2 rounded-full glass border-primary/30 text-primary text-sm font-bold mb-6">
              Traveler Stories
            </motion.span>
            <motion.h2 variants={fadeInUp} className="font-display font-bold text-3xl md:text-5xl mb-4">
              Loved by <span className="text-gradient">Real Travelers</span>
            </motion.h2>
          </motion.div>

          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex -ml-6">
              {testimonials.map((testimonial) => (
                <motion.div
                  key={testimonial.id}
                  className="min-w-0 shrink-0 grow-0 basis-full md:basis-1/2 lg:basis-1/3 pl-6"
                >
                  <div className="p-6 rounded-3xl bg-card border border-border hover:border-primary/30 transition-all h-full relative group hover:shadow-glow">
                    <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full gradient-warm flex items-center justify-center shadow-glow-secondary">
                      <Quote className="w-4 h-4 text-secondary-foreground" />
                    </div>
                    <div className="flex items-center gap-1 mb-2">
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold">{testimonial.vibe}</span>
                    </div>
                    <div className="flex gap-0.5 mb-3">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-secondary text-secondary" />
                      ))}
                    </div>
                    <p className="text-foreground/90 text-sm leading-relaxed mb-4 line-clamp-4">
                      "{testimonial.content}"
                    </p>
                    <div className="flex items-center gap-3">
                      <img src={testimonial.avatar} alt={testimonial.name} className="w-11 h-11 rounded-full object-cover border-2 border-primary/30" loading="lazy" />
                      <div>
                        <h4 className="font-display font-bold text-sm">{testimonial.name}</h4>
                        <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                        <p className="text-xs text-primary font-medium">{testimonial.location}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="flex justify-center items-center gap-4 mt-10">
            <motion.button onClick={scrollPrev} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="w-12 h-12 rounded-full glass flex items-center justify-center text-foreground hover:text-primary transition-all">
              <ChevronLeft className="w-6 h-6" />
            </motion.button>
            <div className="flex gap-2">
              {testimonials.map((_, index) => (
                <motion.button
                  key={index}
                  onClick={() => emblaApi?.scrollTo(index)}
                  className={`h-2 rounded-full transition-all duration-300 ${index === selectedIndex ? "w-8 gradient-primary" : "w-2 bg-muted-foreground/30"}`}
                />
              ))}
            </div>
            <motion.button onClick={scrollNext} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="w-12 h-12 rounded-full glass flex items-center justify-center text-foreground hover:text-primary transition-all">
              <ChevronRight className="w-6 h-6" />
            </motion.button>
          </div>
        </div>
      </section>

      {/* ═══════════════ FREEMIUM SECTION ═══════════════ */}
      <section className="py-24 md:py-32 px-6 relative">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeInUp} className="font-display font-bold text-3xl md:text-5xl mb-4">
              Start Free. <span className="text-gradient">Upgrade When Ready.</span>
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Your companion profile is free forever. Premium unlocks deeper personalization and unlimited voice guidance.
            </motion.p>
          </motion.div>

          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true }} variants={staggerContainer}
            className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto"
          >
            <motion.div variants={fadeInUp} className="p-8 rounded-3xl bg-card border border-border">
              <h3 className="font-display font-bold text-xl mb-2">Free Companion</h3>
              <p className="text-3xl font-display font-bold text-foreground mb-4">$0 <span className="text-sm text-muted-foreground font-normal">/ forever</span></p>
              <ul className="space-y-3 mb-8">
                {["Mood-based destination matching", "3 voice-guided explorations/month", "Hidden gems discovery", "Basic trip memories", "Community access"].map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="w-4 h-4 text-primary flex-shrink-0" />{f}</li>
                ))}
              </ul>
              <Link to="/auth">
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="w-full py-3 rounded-full border-2 border-primary text-primary font-bold hover:bg-primary/10 transition-colors">
                  Get Started Free
                </motion.button>
              </Link>
            </motion.div>
            <motion.div variants={fadeInUp} className="p-8 rounded-3xl bg-card border-2 border-secondary/50 relative overflow-hidden">
              <div className="absolute top-0 right-0 px-4 py-1 rounded-bl-xl gradient-warm text-secondary-foreground text-xs font-bold">Popular</div>
              <h3 className="font-display font-bold text-xl mb-2">Premium Companion</h3>
              <p className="text-3xl font-display font-bold text-foreground mb-4">$12 <span className="text-sm text-muted-foreground font-normal">/ month</span></p>
              <ul className="space-y-3 mb-8">
                {["Everything in Free", "Unlimited voice guidance", "Offline mode & cached maps", "AI mood journal & memories", "AR experience access", "Priority hidden gems", "Cross-trip learning"].map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="w-4 h-4 text-secondary flex-shrink-0" />{f}</li>
                ))}
              </ul>
              <Link to="/auth">
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="w-full py-3 rounded-full gradient-warm text-secondary-foreground font-bold shadow-glow-secondary">
                  Start 14-Day Free Trial
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ PARTNERS ═══════════════ */}
      <section id="partners" className="py-24 md:py-32 px-6 relative">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="initial" whileInView="animate" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="grid lg:grid-cols-2 gap-16 items-center"
          >
            <div>
              <motion.span variants={fadeInUp} className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass border-secondary/30 text-secondary text-sm font-bold mb-6">
                <Building2 className="w-4 h-4" />
                For Tourism Partners
              </motion.span>
              <motion.h2 variants={fadeInUp} className="font-display font-bold text-3xl md:text-5xl mb-6">
                Connect with <span className="text-gradient">Mood-Ready Travelers</span>
              </motion.h2>
              <motion.p variants={fadeInUp} className="text-muted-foreground text-lg mb-8 leading-relaxed">
                Join Aero's partner ecosystem. Reach travelers who are actively seeking experiences that match their mood — 
                not just browsing. Higher conversion, deeper engagement.
              </motion.p>
              <motion.div variants={fadeInUp}>
                <Link to="/business/auth">
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="px-8 py-4 rounded-full gradient-primary text-primary-foreground font-bold shadow-glow">
                    Become a Partner
                  </motion.button>
                </Link>
              </motion.div>
            </div>
            <motion.div variants={staggerContainer} className="grid grid-cols-2 gap-4">
              {partnerBenefits.map((benefit, i) => (
                <motion.div
                  key={i}
                  variants={fadeInUp}
                  whileHover={{ y: -5 }}
                  className="p-5 rounded-2xl bg-card border border-border hover:border-secondary/30 transition-all hover:shadow-glow-secondary"
                >
                  <div className="w-10 h-10 rounded-xl gradient-warm flex items-center justify-center mb-3">
                    <benefit.icon className="w-5 h-5 text-secondary-foreground" />
                  </div>
                  <h3 className="font-display font-bold text-sm mb-1">{benefit.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{benefit.description}</p>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ EMOTIONAL CTA ═══════════════ */}
      <section className="py-24 md:py-32 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto text-center"
        >
          <motion.h2 className="font-display font-bold text-3xl md:text-5xl mb-6">
            The world is full of magic places.
            <br />
            <span className="text-gradient">You just need the right companion.</span>
          </motion.h2>
          <motion.p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
            Stop scrolling through reviews. Start exploring with someone who understands your mood, 
            remembers your journey, and discovers the moments that matter most.
          </motion.p>
          <Link to="/auth">
            <motion.button 
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.95 }}
              className="px-12 py-5 rounded-full gradient-warm text-secondary-foreground font-bold text-lg shadow-glow-secondary"
            >
              Create My Free Companion Profile
            </motion.button>
          </Link>
        </motion.div>
      </section>

      <WhyAeroSection />

      {/* ═══════════════ FOOTER ═══════════════ */}
      <footer className="border-t border-border py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-2 md:col-span-1">
              <Link to="/" className="flex items-center gap-2.5 mb-6">
                <img src={import.meta.env.VITE_PUBLIC_URL ? `${import.meta.env.VITE_PUBLIC_URL}/assets/logo.png` : '/assets/logo.png'} alt="Aero" className="w-10 h-10" />
                <span className="font-display font-bold text-xl">Aero</span>
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Your AI travel companion. Adapts to your mood, discovers hidden magic, remembers every moment.
              </p>
            </div>
            <div>
              <h4 className="font-display font-bold mb-4">Explore</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li><a href="#destinations" className="hover:text-primary transition-colors">Destinations</a></li>
                <li><a href="#how-it-works" className="hover:text-primary transition-colors">How It Works</a></li>
                <li><Link to="/services" className="hover:text-primary transition-colors">Experiences</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-bold mb-4">Company</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li><Link to="/about" className="hover:text-primary transition-colors">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-primary transition-colors">Contact</Link></li>
                <li><a href="#partners" className="hover:text-primary transition-colors">Partners</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-display font-bold mb-4">Legal</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li><Link to="/privacy" className="hover:text-primary transition-colors">Privacy</Link></li>
                <li><Link to="/terms" className="hover:text-primary transition-colors">Terms</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">© 2025 Aero. All rights reserved.</p>
            <div className="flex items-center gap-4"><ThemeToggle /></div>
          </div>
        </div>
      </footer>

      {/* ═══════════════ VIBE PREVIEW MODAL ═══════════════ */}
      <Dialog open={showVibePreview} onOpenChange={setShowVibePreview}>
        <DialogContent className="max-w-lg bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Your Mood-Matched Preview</DialogTitle>
            <DialogDescription>Based on: "{vibeInput}"</DialogDescription>
          </DialogHeader>
          {(() => {
            const match = getVibeMatch();
            return (
              <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden h-48">
                  <img src={match.image} alt={match.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-4 left-4">
                    <span className="px-3 py-1 rounded-full bg-secondary/90 text-secondary-foreground text-xs font-bold">{match.mood}</span>
                    <h3 className="font-display font-bold text-xl text-white mt-2">{match.name}</h3>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{match.description}</p>
                <div className="flex flex-wrap gap-2">
                  {match.highlights.map((h, i) => (
                    <span key={i} className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">{h}</span>
                  ))}
                </div>
                <div className="flex gap-3 pt-2">
                  <Link to="/auth" className="flex-1">
                    <motion.button whileTap={{ scale: 0.98 }} className="w-full py-3 rounded-full gradient-warm text-secondary-foreground font-bold text-sm shadow-glow-secondary">
                      Create My Profile & Plan This Trip
                    </motion.button>
                  </Link>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ═══════════════ DESTINATION MODAL ═══════════════ */}
      <Dialog open={!!selectedDestination} onOpenChange={() => setSelectedDestination(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0 bg-card border-border">
          {selectedDestination && (
            <>
              <div className="relative h-64 md:h-80 w-full">
                <img src={selectedDestination.image} alt={selectedDestination.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className={`absolute top-4 left-4 px-4 py-1.5 rounded-full bg-gradient-to-r ${selectedDestination.color} text-white text-xs font-bold`}>
                  {selectedDestination.tag}
                </div>
                <div className="absolute top-4 right-12 flex gap-2">
                  <motion.button whileHover={{ scale: 1.1 }} className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
                    <Heart className="w-5 h-5" />
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.1 }} className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
                    <Share2 className="w-5 h-5" />
                  </motion.button>
                </div>
                <div className="absolute bottom-6 left-6 right-6">
                  <h2 className="font-display font-bold text-3xl md:text-4xl text-white mb-2">{selectedDestination.name}</h2>
                  <div className="flex items-center gap-4 text-white/90">
                    <div className="flex items-center gap-1">
                      <Star className="w-5 h-5 fill-secondary text-secondary" />
                      <span className="font-semibold">{selectedDestination.rating}</span>
                      <span className="text-white/70">({selectedDestination.reviews.length} reviews)</span>
                    </div>
                    <span className="font-bold text-xl">{selectedDestination.price}</span>
                  </div>
                </div>
              </div>

              <div className="p-6 md:p-8 space-y-6">
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
                    <Clock className="w-4 h-4" />{selectedDestination.duration}
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 text-secondary text-sm font-medium">
                    <Users className="w-4 h-4" />{selectedDestination.groupSize}
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-medium">
                    <Compass className="w-4 h-4" />{selectedDestination.mood}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-bold text-lg mb-2">About This Trip</h3>
                  <p className="text-muted-foreground leading-relaxed">{selectedDestination.description}</p>
                </div>

                <div>
                  <h3 className="font-display font-bold text-lg mb-3">Trip Highlights</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedDestination.highlights.map((h, i) => (
                      <div key={i} className="flex items-center gap-2 text-foreground">
                        <div className="w-2 h-2 rounded-full gradient-primary" />
                        <span className="text-sm">{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-bold text-lg mb-3">What's Included</h3>
                  <div className="flex flex-wrap gap-3">
                    {selectedDestination.amenities.map((amenity, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/50 text-sm">
                        <Check className="w-4 h-4 text-primary" />
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-bold text-lg mb-3">Traveler Reviews</h3>
                  <div className="space-y-3">
                    {selectedDestination.reviews.map((review, i) => (
                      <div key={i} className="p-4 rounded-2xl bg-muted/30 border border-border/50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-sm">{review.name}</span>
                          <div className="flex gap-0.5">
                            {[...Array(review.rating)].map((_, j) => (
                              <Star key={j} className="w-3.5 h-3.5 fill-secondary text-secondary" />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {!showBookingForm ? (
                    <motion.div key="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col sm:flex-row gap-4 pt-4">
                      <motion.button whileTap={{ scale: 0.98 }} onClick={() => setShowBookingForm(true)} className="flex-1 px-8 py-4 rounded-full gradient-primary text-primary-foreground font-bold text-lg shadow-glow">
                        Book Now
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.98 }} className="px-8 py-4 rounded-full border-2 border-primary text-primary font-bold hover:bg-primary/10 transition-colors">
                        Contact Us
                      </motion.button>
                    </motion.div>
                  ) : (
                    <motion.div key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="pt-4 space-y-6 border-t border-border">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display font-bold text-lg">Complete Your Booking</h3>
                        <motion.button whileTap={{ scale: 0.95 }} onClick={() => setShowBookingForm(false)} className="text-sm text-muted-foreground hover:text-primary">← Back</motion.button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Your Name</label>
                          <input value={bookingName} onChange={e => setBookingName(e.target.value)} placeholder="Full name" className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm" />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Email *</label>
                          <input type="email" value={bookingEmail} onChange={e => setBookingEmail(e.target.value)} placeholder="your@email.com" className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm" />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Phone (optional, for SMS updates)</label>
                        <input type="tel" value={bookingPhone} onChange={e => setBookingPhone(e.target.value)} placeholder="+1 555 000 0000" className="w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm" />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Travel Date *</label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button className={cn("w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm text-left flex items-center gap-2", !travelDate && "text-muted-foreground")}>
                                <CalendarIcon className="w-4 h-4" />
                                {travelDate ? format(travelDate, "MMM d, yyyy") : "Select date"}
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={travelDate} onSelect={setTravelDate} disabled={(date) => date < new Date()} /></PopoverContent>
                          </Popover>
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Return Date *</label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button className={cn("w-full px-4 py-3 rounded-xl bg-muted/50 border border-border text-sm text-left flex items-center gap-2", !returnDate && "text-muted-foreground")}>
                                <CalendarIcon className="w-4 h-4" />
                                {returnDate ? format(returnDate, "MMM d, yyyy") : "Select date"}
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={returnDate} onSelect={setReturnDate} disabled={(date) => date < (travelDate || new Date())} /></PopoverContent>
                          </Popover>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-3 block">Travelers</label>
                        <div className="flex gap-6">
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-muted-foreground">Adults</span>
                            <div className="flex items-center gap-2">
                              <motion.button whileTap={{ scale: 0.9 }} onClick={() => setTravelers(p => ({ ...p, adults: Math.max(1, p.adults - 1) }))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center"><Minus className="w-4 h-4" /></motion.button>
                              <span className="w-6 text-center font-semibold">{travelers.adults}</span>
                              <motion.button whileTap={{ scale: 0.9 }} onClick={() => setTravelers(p => ({ ...p, adults: p.adults + 1 }))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center"><Plus className="w-4 h-4" /></motion.button>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-muted-foreground">Children</span>
                            <div className="flex items-center gap-2">
                              <motion.button whileTap={{ scale: 0.9 }} onClick={() => setTravelers(p => ({ ...p, children: Math.max(0, p.children - 1) }))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center"><Minus className="w-4 h-4" /></motion.button>
                              <span className="w-6 text-center font-semibold">{travelers.children}</span>
                              <motion.button whileTap={{ scale: 0.9 }} onClick={() => setTravelers(p => ({ ...p, children: p.children + 1 }))} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center"><Plus className="w-4 h-4" /></motion.button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-3 block">Extras</label>
                        <div className="grid grid-cols-2 gap-3">
                          {extraOptions.map(extra => (
                            <motion.button
                              key={extra.id}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => toggleExtra(extra.id)}
                              className={cn("flex items-center gap-3 p-3 rounded-xl border transition-all text-left text-sm", extras.includes(extra.id) ? "border-primary bg-primary/10" : "border-border hover:border-primary/30")}
                            >
                              <div className={cn("w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors", extras.includes(extra.id) ? "border-primary bg-primary" : "border-border")}>
                                {extras.includes(extra.id) && <Check className="w-3 h-3 text-primary-foreground" />}
                              </div>
                              <div>
                                <span className="font-medium block text-foreground">{extra.label}</span>
                                <span className="text-xs text-muted-foreground">+${extra.price}</span>
                              </div>
                            </motion.button>
                          ))}
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20">
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-lg">Total</span>
                          <span className="font-display font-bold text-2xl text-primary">${calculateTotal().toLocaleString()}</span>
                        </div>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleConfirmBooking}
                        disabled={bookingLoading}
                        className="w-full py-4 rounded-full gradient-primary text-primary-foreground font-bold text-lg shadow-glow disabled:opacity-50"
                      >
                        {bookingLoading ? "Processing..." : "Confirm Booking"}
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
    </PageTransition>
  );
};

export default Index;
