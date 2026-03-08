import { motion, useScroll, useTransform, useSpring, useMotionValue, AnimatePresence } from "framer-motion";
import { MapPin, Compass, Star, ArrowRight, Plane, Mountain, Palmtree, Camera, ChevronDown, Globe, Users, Shield, Play, Quote, ChevronLeft, ChevronRight, Menu, X, Clock, Heart, Share2, Wifi, Coffee, Car, CalendarIcon, Minus, Plus, Check, Utensils, Sparkles, User } from "lucide-react";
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

// Spring config for smooth animations
const springConfig = { stiffness: 300, damping: 30, mass: 1 };

// Magnetic button hook
const useMagneticEffect = () => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) * 0.15);
    y.set((e.clientY - centerY) * 0.15);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return { springX, springY, handleMouseMove, handleMouseLeave };
};

const destinations = [
  {
    id: 1,
    name: "Bali, Indonesia",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
    rating: 4.9,
    price: "From $899",
    tag: "Tropical Paradise",
    color: "from-primary to-accent",
    description: "Experience the magic of Bali with its stunning temples, lush rice terraces, and world-class beaches. Perfect for spiritual retreats and adventure seekers alike.",
    duration: "7 Days",
    groupSize: "2-12 people",
    amenities: ["Free WiFi", "Breakfast", "Airport Transfer"],
    highlights: ["Ubud Rice Terraces", "Tanah Lot Temple", "Seminyak Beach", "Mount Batur Sunrise"],
    reviews: [
      { name: "Anna M.", rating: 5, comment: "Absolutely breathtaking! The guides were amazing and every detail was perfect." },
      { name: "John D.", rating: 5, comment: "Best vacation of my life. The cultural experiences were unforgettable." },
      { name: "Sophie L.", rating: 4, comment: "Beautiful destination, great organization. Would definitely recommend!" }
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
    description: "Discover the breathtaking beauty of the Swiss Alps with pristine mountain peaks, charming villages, and world-renowned ski slopes.",
    duration: "5 Days",
    groupSize: "4-10 people",
    amenities: ["Ski Equipment", "Mountain Guide", "Luxury Lodge"],
    highlights: ["Matterhorn Views", "Zermatt Village", "Glacier Express", "Alpine Hiking"],
    reviews: [
      { name: "Michael R.", rating: 5, comment: "The views are absolutely spectacular. A must-visit for nature lovers!" },
      { name: "Emma W.", rating: 5, comment: "Perfect winter getaway. The lodge was cozy and the skiing was incredible." },
      { name: "David K.", rating: 4, comment: "Great experience overall. The mountain guides were very knowledgeable." }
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
    description: "Immerse yourself in the iconic blue domes and stunning sunsets of Santorini. Experience Greek hospitality at its finest.",
    duration: "6 Days",
    groupSize: "2-8 people",
    amenities: ["Wine Tasting", "Sunset Cruise", "Private Villa"],
    highlights: ["Oia Sunset", "Caldera Views", "Black Sand Beaches", "Ancient Akrotiri"],
    reviews: [
      { name: "Lisa P.", rating: 5, comment: "The most romantic destination! Perfect for our honeymoon." },
      { name: "Mark T.", rating: 5, comment: "Stunning views everywhere you look. The food was incredible too!" },
      { name: "Rachel G.", rating: 5, comment: "A dream come true. Every moment was picture-perfect." }
    ]
  },
  {
    id: 4,
    name: "Tokyo, Japan",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80",
    rating: 4.7,
    price: "From $1,199",
    tag: "Cultural Journey",
    color: "from-primary to-secondary",
    description: "Explore the perfect blend of ancient traditions and cutting-edge modernity in Tokyo. From serene temples to neon-lit streets.",
    duration: "8 Days",
    groupSize: "2-15 people",
    amenities: ["JR Pass", "Tea Ceremony", "Local Guide"],
    highlights: ["Shibuya Crossing", "Senso-ji Temple", "Mount Fuji Day Trip", "Tsukiji Market"],
    reviews: [
      { name: "Chris H.", rating: 5, comment: "Tokyo exceeded all expectations. The culture is fascinating!" },
      { name: "Amy S.", rating: 4, comment: "Amazing food scene and the technology is mind-blowing." },
      { name: "Tom B.", rating: 5, comment: "The perfect mix of tradition and innovation. Loved every minute!" }
    ]
  }
];

const features = [
  {
    icon: Globe,
    title: "Global Destinations",
    description: "Explore 500+ handpicked locations across all continents.",
    gradient: "gradient-primary"
  },
  {
    icon: Users,
    title: "Expert Guides",
    description: "Connect with passionate local guides for authentic experiences.",
    gradient: "gradient-warm"
  },
  {
    icon: Shield,
    title: "Safe Travel",
    description: "24/7 support and comprehensive travel insurance included.",
    gradient: "gradient-primary"
  },
  {
    icon: Camera,
    title: "Unique Experiences",
    description: "Curated activities you won't find anywhere else.",
    gradient: "gradient-warm"
  }
];

const stats = [
  { value: "500+", label: "Destinations", icon: MapPin },
  { value: "50K+", label: "Happy Travelers", icon: Users },
  { value: "4.9", label: "Rating", icon: Star },
  { value: "24/7", label: "Support", icon: Shield }
];

const testimonials = [
  {
    id: 1,
    name: "Sarah Johnson",
    role: "Adventure Enthusiast",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80",
    content: "Wanderlust made my dream trip to Bali absolutely magical. Every detail was perfectly planned, and the local guides were incredible!",
    rating: 5,
    location: "Bali, Indonesia"
  },
  {
    id: 2,
    name: "Michael Chen",
    role: "Travel Photographer",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&q=80",
    content: "As a photographer, I need destinations that inspire. Wanderlust consistently delivers breathtaking locations I never knew existed.",
    rating: 5,
    location: "Swiss Alps"
  },
  {
    id: 3,
    name: "Emma Williams",
    role: "Solo Traveler",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&q=80",
    content: "Traveling solo can be daunting, but with Wanderlust I always feel safe and supported. Their 24/7 service is a game-changer!",
    rating: 5,
    location: "Tokyo, Japan"
  },
  {
    id: 4,
    name: "David Park",
    role: "Family Traveler",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&q=80",
    content: "Planning family trips used to be stressful. Now, Wanderlust handles everything, and our kids have the best adventures!",
    rating: 5,
    location: "Santorini, Greece"
  },
  {
    id: 5,
    name: "Lisa Martinez",
    role: "Wellness Seeker",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&q=80",
    content: "The wellness retreats curated by Wanderlust transformed my perspective on travel. It's not just a trip, it's a life experience.",
    rating: 5,
    location: "Maldives"
  }
];

const Index = () => {
  const heroRef = useRef(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });
  
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  // Mobile menu state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Testimonials Carousel
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true, 
    align: "start",
    skipSnaps: false,
    containScroll: "trimSnaps"
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  // Destination modal state
  const [selectedDestination, setSelectedDestination] = useState<typeof destinations[0] | null>(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingEmail, setBookingEmail] = useState("");
  const [bookingName, setBookingName] = useState("");
  
  // Booking form state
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
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields including your email.",
        variant: "destructive",
      });
      return;
    }

    setBookingLoading(true);

    try {
      const totalPrice = calculateTotal();
      const extraLabels = extras.map(id => extraOptions.find(e => e.id === id)?.label || id);

      // Save booking to database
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
          total_price: totalPrice,
          email: bookingEmail,
          customer_name: bookingName || null,
          status: "pending",
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      // Send confirmation email
      const { error: emailError } = await supabase.functions.invoke("send-booking-confirmation", {
        body: {
          email: bookingEmail,
          customerName: bookingName,
          destinationName: selectedDestination.name,
          travelDate: format(travelDate, "MMM d, yyyy"),
          returnDate: format(returnDate, "MMM d, yyyy"),
          adults: travelers.adults,
          children: travelers.children,
          extras: extraLabels,
          totalPrice: totalPrice,
          bookingId: booking.id,
        },
      });

      if (emailError) {
        console.error("Email error:", emailError);
      }

      toast({
        title: "Booking Confirmed!",
        description: "Check your email for confirmation details.",
      });

      setSelectedDestination(null);
      setShowBookingForm(false);
      setTravelDate(undefined);
      setReturnDate(undefined);
      setTravelers({ adults: 2, children: 0 });
      setExtras([]);
      setBookingEmail("");
      setBookingName("");

      if (user) {
        navigate("/dashboard");
      }
    } catch (error: any) {
      console.error("Booking error:", error);
      toast({
        title: "Booking Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setBookingLoading(false);
    }
  };

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    
    // Auto-play
    const autoplay = setInterval(() => {
      if (emblaApi.canScrollNext()) {
        emblaApi.scrollNext();
      } else {
        emblaApi.scrollTo(0);
      }
    }, 5000);

    return () => {
      clearInterval(autoplay);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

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
          whileHover={{ scale: 1.01 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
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
          
          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {["Home", "Destinations", "Experiences", "About"].map((item, index) => (
              <motion.a 
                key={item}
                href={item === "Destinations" ? "#destinations" : item === "Home" ? "#" : `/${item.toLowerCase()}`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                whileHover={{ y: -3 }}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-primary transition-all duration-300 relative group"
              >
                {item}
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
                  Login
                </motion.button>
              </Link>
            )}
            
            {/* Mobile Menu Button */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden w-10 h-10 rounded-full glass flex items-center justify-center text-foreground"
            >
              <AnimatePresence mode="wait">
                {isMobileMenuOpen ? (
                  <motion.div
                    key="close"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <X className="w-5 h-5" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="menu"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Menu className="w-5 h-5" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </motion.div>
      </motion.nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed top-0 right-0 h-full w-72 glass-strong shadow-elevated z-50 md:hidden p-6 pt-24"
            >
              <nav className="flex flex-col gap-2">
                {["Home", "Destinations", "Experiences", "About"].map((item, index) => (
                  <motion.a
                    key={item}
                    href={item === "Destinations" ? "#destinations" : item === "Home" ? "#" : `/${item.toLowerCase()}`}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + index * 0.05 }}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="px-4 py-3 rounded-xl text-foreground font-medium hover:bg-primary/10 hover:text-primary transition-all duration-300"
                  >
                    {item}
                  </motion.a>
                ))}
                <motion.button
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 }}
                  whileTap={{ scale: 0.95 }}
                  className="mt-4 w-full px-5 py-3 rounded-full gradient-warm text-secondary-foreground font-bold shadow-glow-secondary"
                >
                  Book Now
                </motion.button>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 gradient-mesh" />
        <div className="absolute inset-0 dot-pattern opacity-30" />
        
        {/* Floating Blobs */}
        <motion.div 
          style={{ y: heroY }}
          className="blob blob-primary w-[800px] h-[800px] -top-40 -right-40 animate-pulse-glow"
        />
        <motion.div 
          className="blob blob-secondary w-[600px] h-[600px] -bottom-40 -left-40 animate-float"
        />
        <motion.div 
          className="blob blob-accent w-[400px] h-[400px] top-1/3 left-1/4 animate-float-delayed"
        />

        {/* Decorative Elements */}
        <div className="absolute top-1/4 right-1/4 w-20 h-20 border-2 border-primary/20 rounded-full animate-rotate-slow" />
        <div className="absolute bottom-1/4 left-1/3 w-32 h-32 border border-secondary/30 rounded-full animate-rotate-slow" style={{ animationDirection: 'reverse' }} />

        <motion.div 
          style={{ opacity: heroOpacity }}
          className="relative z-10 max-w-6xl mx-auto text-center px-6 pt-20"
        >
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            {/* Badge */}
            <motion.div 
              variants={fadeInUp}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-primary/15 border-2 border-primary/40 mb-8 shadow-lg"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
              <span className="text-sm md:text-base font-bold text-primary">Explore 500+ Destinations Worldwide</span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1 
              variants={fadeInUp}
              className="font-display font-extrabold text-5xl md:text-7xl lg:text-8xl leading-[1.05] mb-8"
            >
              <span className="block">Discover Your</span>
              <span className="text-gradient">Next Adventure</span>
            </motion.h1>

            {/* Subheading */}
            <motion.p 
              variants={fadeInUp}
              className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-12 leading-relaxed"
            >
              From pristine beaches to majestic mountains, find your perfect escape. 
              Curated travel experiences that create memories lasting a lifetime.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div 
              variants={fadeInUp}
              className="flex flex-col sm:flex-row gap-4 justify-center mb-16"
            >
              <motion.button 
                whileHover={{ scale: 1.05, y: -5, boxShadow: "0 25px 50px -12px hsl(var(--glow-primary) / 0.4)" }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                className="px-10 py-4 rounded-full gradient-primary text-primary-foreground font-bold text-lg shadow-glow flex items-center justify-center gap-2 group btn-ripple"
              >
                Start Exploring
                <motion.span
                  className="inline-block"
                  initial={{ x: 0 }}
                  whileHover={{ x: 5 }}
                >
                  <ArrowRight className="w-5 h-5" />
                </motion.span>
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05, y: -5, borderColor: "hsl(var(--secondary))" }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                className="px-10 py-4 rounded-full glass text-foreground font-bold text-lg border-2 border-secondary/50 hover:shadow-glow-secondary transition-all flex items-center justify-center gap-2 group"
              >
                <Play className="w-5 h-5 group-hover:scale-110 transition-transform" />
                Watch Video
              </motion.button>
            </motion.div>

            {/* Stats */}
            <motion.div 
              variants={fadeInUp}
              className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 max-w-4xl mx-auto"
            >
              {stats.map((stat, index) => (
                <motion.div 
                  key={index}
                  whileHover={{ 
                    scale: 1.05, 
                    y: -5,
                    boxShadow: "0 20px 40px -12px hsl(var(--glow-primary) / 0.4)"
                  }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 17 }}
                  className="bg-card/90 backdrop-blur-md border-2 border-primary/30 rounded-2xl p-4 md:p-6 cursor-pointer group shadow-lg"
                >
                  <motion.div
                    whileHover={{ rotate: [0, -10, 10, 0] }}
                    transition={{ duration: 0.5 }}
                    className="w-10 h-10 md:w-12 md:h-12 rounded-xl gradient-primary flex items-center justify-center mx-auto mb-3 shadow-glow"
                  >
                    <stat.icon className="w-5 h-5 md:w-6 md:h-6 text-primary-foreground group-hover:scale-110 transition-transform" />
                  </motion.div>
                  <div className="font-display font-bold text-xl md:text-3xl text-foreground">{stat.value}</div>
                  <div className="text-xs md:text-sm text-muted-foreground font-medium">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          {/* Scroll Indicator */}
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
              <span className="text-xs font-medium">Scroll to explore</span>
              <ChevronDown className="w-5 h-5" />
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* Destinations Section */}
      <section id="destinations" className="py-32 px-6 relative">
        <div className="absolute inset-0 grid-pattern opacity-50" />
        
        <div className="max-w-7xl mx-auto relative">
          <motion.div 
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
            className="text-center mb-20"
          >
            <motion.span 
              variants={fadeInUp}
              className="inline-block px-5 py-2 rounded-full gradient-warm text-secondary-foreground text-sm font-bold mb-6"
            >
              Featured Destinations
            </motion.span>
            <motion.h2 
              variants={fadeInUp}
              className="font-display font-bold text-4xl md:text-6xl mb-6"
            >
              Trending Places to
              <span className="text-gradient"> Explore</span>
            </motion.h2>
            <motion.p 
              variants={fadeInUp}
              className="text-muted-foreground text-lg max-w-2xl mx-auto"
            >
              Discover our most sought-after destinations, handpicked for unforgettable experiences.
            </motion.p>
          </motion.div>

          <motion.div 
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-50px" }}
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {destinations.map((destination, index) => (
              <motion.div
                key={destination.id}
                variants={scaleIn}
                whileHover={{ y: -15, rotateY: 5 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="group cursor-pointer perspective-1000"
                onClick={() => handleOpenModal(destination)}
              >
                <div className="relative rounded-3xl overflow-hidden bg-card shadow-elevated hover:shadow-glow transition-all duration-500">
                  <div className="relative h-72 overflow-hidden img-zoom">
                    <motion.img 
                      src={destination.image} 
                      alt={destination.name}
                      className="w-full h-full object-cover transition-transform duration-700"
                      whileHover={{ scale: 1.15 }}
                      transition={{ duration: 0.7 }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent group-hover:from-black/80 transition-all duration-500" />
                    <motion.div 
                      className={`absolute top-4 left-4 px-4 py-1.5 rounded-full bg-gradient-to-r ${destination.color} text-white text-xs font-bold`}
                      whileHover={{ scale: 1.1 }}
                    >
                      {destination.tag}
                    </motion.div>
                    <div className="absolute bottom-4 left-4 right-4 transform group-hover:translate-y-0 translate-y-2 transition-transform duration-300">
                      <h3 className="font-display font-bold text-xl text-white mb-1">{destination.name}</h3>
                      <div className="flex items-center justify-between">
                        <span className="text-white/90 font-semibold">{destination.price}</span>
                        <motion.div 
                          className="flex items-center gap-1 text-white"
                          whileHover={{ scale: 1.1 }}
                        >
                          <Star className="w-4 h-4 fill-secondary text-secondary" />
                          <span className="text-sm font-medium">{destination.rating}</span>
                        </motion.div>
                      </div>
                    </div>
                    {/* Hover overlay with explore button */}
                    <motion.div 
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      initial={{ opacity: 0 }}
                    >
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="px-6 py-3 rounded-full bg-white/90 text-primary font-bold text-sm backdrop-blur-sm"
                      >
                        View Details →
                      </motion.button>
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="text-center mt-16"
          >
            <motion.button 
              whileHover={{ 
                scale: 1.05, 
                boxShadow: "0 20px 40px -15px hsl(var(--glow-primary) / 0.4)"
              }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-full glass text-primary font-bold text-lg border-2 border-primary/30 hover:border-primary transition-all group"
            >
              View All Destinations
              <motion.span
                initial={{ x: 0 }}
                whileHover={{ x: 5 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.span>
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="blob blob-primary w-[500px] h-[500px] top-0 -right-40 opacity-50" />
        <div className="blob blob-secondary w-[400px] h-[400px] bottom-0 -left-40 opacity-50" />
        
        <div className="max-w-7xl mx-auto relative">
          <motion.div 
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
            className="grid lg:grid-cols-2 gap-20 items-center"
          >
            <div>
              <motion.span 
                variants={fadeInUp}
                className="inline-block px-5 py-2 rounded-full glass border-primary/30 text-primary text-sm font-bold mb-6"
              >
                Why Aero
              </motion.span>
              <motion.h2 
                variants={fadeInUp}
                className="font-display font-bold text-4xl md:text-5xl mb-6"
              >
                Travel Made
                <span className="text-gradient"> Extraordinary</span>
              </motion.h2>
              <motion.p 
                variants={fadeInUp}
                className="text-muted-foreground text-lg mb-12 leading-relaxed"
              >
                We handle all the details so you can focus on creating unforgettable memories with the people you love.
              </motion.p>
              
              <motion.div 
                variants={staggerContainer}
                className="grid gap-6"
              >
                {features.map((feature, index) => (
                  <motion.div 
                    key={index}
                    variants={fadeInUp}
                    whileHover={{ x: 10 }}
                    className="flex gap-5 p-5 rounded-2xl glass card-hover"
                  >
                    <div className={`w-14 h-14 rounded-2xl ${feature.gradient} flex items-center justify-center shrink-0 shadow-glow`}>
                      <feature.icon className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-lg mb-1">{feature.title}</h3>
                      <p className="text-muted-foreground">{feature.description}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>

            <motion.div 
              variants={scaleIn}
              className="relative"
            >
              <div className="relative rounded-[2.5rem] overflow-hidden shadow-glow">
                <img 
                  src="https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=800&q=80"
                  alt="Beach paradise"
                  className="w-full aspect-[4/5] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
              </div>
              
              {/* Floating Cards */}
              <motion.div 
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5 }}
                className="absolute -left-8 top-1/4 glass-strong rounded-2xl p-4 shadow-elevated"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl gradient-warm flex items-center justify-center">
                    <Star className="w-6 h-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-2xl">4.9</div>
                    <div className="text-xs text-muted-foreground">50K+ Reviews</div>
                  </div>
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.7 }}
                className="absolute -right-8 bottom-1/4 glass-strong rounded-2xl p-4 shadow-elevated"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center">
                    <Users className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-2xl">50K+</div>
                    <div className="text-xs text-muted-foreground">Happy Travelers</div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0 gradient-mesh opacity-50" />
        <div className="blob blob-secondary w-[600px] h-[600px] -top-40 -left-40 opacity-30" />
        <div className="blob blob-primary w-[500px] h-[500px] -bottom-40 -right-40 opacity-30" />
        
        <div className="max-w-7xl mx-auto relative">
          <motion.div 
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
            className="text-center mb-16"
          >
            <motion.span 
              variants={fadeInUp}
              className="inline-block px-5 py-2 rounded-full gradient-primary text-primary-foreground text-sm font-bold mb-6"
            >
              Testimonials
            </motion.span>
            <motion.h2 
              variants={fadeInUp}
              className="font-display font-bold text-4xl md:text-6xl mb-6"
            >
              What Our Travelers
              <span className="text-gradient"> Say</span>
            </motion.h2>
            <motion.p 
              variants={fadeInUp}
              className="text-muted-foreground text-lg max-w-2xl mx-auto"
            >
              Real stories from real adventurers who discovered their perfect journeys with us.
            </motion.p>
          </motion.div>

          {/* Carousel */}
          <div className="relative px-2">
            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex touch-pan-y -ml-4">
                {testimonials.map((testimonial, index) => (
                  <motion.div
                    key={testimonial.id}
                    className="flex-[0_0_85%] min-w-0 sm:flex-[0_0_70%] md:flex-[0_0_45%] lg:flex-[0_0_32%] pl-4"
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <motion.div 
                      className="bg-card/95 backdrop-blur-md border border-border/50 rounded-2xl p-5 md:p-6 h-full relative group shadow-lg"
                      whileHover={{ 
                        y: -8,
                        boxShadow: "0 20px 40px -12px hsl(var(--glow-primary) / 0.3)"
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      {/* Quote Icon */}
                      <motion.div 
                        className="absolute -top-3 -right-3 w-10 h-10 rounded-full gradient-warm flex items-center justify-center shadow-glow-secondary"
                        whileHover={{ rotate: 15, scale: 1.1 }}
                      >
                        <Quote className="w-4 h-4 text-secondary-foreground" />
                      </motion.div>

                      {/* Stars */}
                      <div className="flex gap-0.5 mb-3">
                        {[...Array(testimonial.rating)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-secondary text-secondary" />
                        ))}
                      </div>

                      {/* Content */}
                      <p className="text-foreground/90 text-sm md:text-base leading-relaxed mb-4 line-clamp-4">
                        "{testimonial.content}"
                      </p>

                      {/* Author */}
                      <div className="flex items-center gap-3">
                        <img 
                          src={testimonial.avatar} 
                          alt={testimonial.name}
                          className="w-11 h-11 rounded-full object-cover border-2 border-primary/30"
                        />
                        <div>
                          <h4 className="font-display font-bold text-sm md:text-base">{testimonial.name}</h4>
                          <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                          <p className="text-xs text-primary font-medium">{testimonial.location}</p>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-center items-center gap-4 mt-10">
              <motion.button
                onClick={scrollPrev}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="w-12 h-12 rounded-full glass flex items-center justify-center text-foreground hover:text-primary hover:shadow-glow transition-all"
              >
                <ChevronLeft className="w-6 h-6" />
              </motion.button>
              
              {/* Dots */}
              <div className="flex gap-2">
                {testimonials.map((_, index) => (
                  <motion.button
                    key={index}
                    onClick={() => emblaApi?.scrollTo(index)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      index === selectedIndex 
                        ? "w-8 gradient-primary" 
                        : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                    }`}
                    whileHover={{ scale: 1.2 }}
                    whileTap={{ scale: 0.9 }}
                  />
                ))}
              </div>

              <motion.button
                onClick={scrollNext}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="w-12 h-12 rounded-full glass flex items-center justify-center text-foreground hover:text-primary hover:shadow-glow transition-all"
              >
                <ChevronRight className="w-6 h-6" />
              </motion.button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-5xl mx-auto"
        >
          <div className="relative gradient-hero rounded-[3rem] p-16 md:p-20 text-center overflow-hidden">
            {/* Decorative */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-60 h-60 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 border border-white/10 rounded-full" />
            
            <div className="relative z-10">
              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="font-display font-bold text-4xl md:text-6xl text-white mb-6"
              >
                Ready for Your
                <br />
                Next Adventure?
              </motion.h2>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="text-white/80 text-lg md:text-xl max-w-xl mx-auto mb-10"
              >
                Join thousands of travelers who have discovered their perfect destinations with us.
              </motion.p>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4 }}
                className="flex flex-col sm:flex-row gap-4 justify-center"
              >
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-10 py-4 rounded-full bg-white text-primary font-bold text-lg hover:shadow-xl transition-all"
                >
                  Get Started Free
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-10 py-4 rounded-full border-2 border-white/50 text-white font-bold text-lg hover:bg-white/10 transition-all"
                >
                  Contact Sales
                </motion.button>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-2 md:col-span-1">
              <Link to="/" className="flex items-center gap-2.5 mb-6">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-glow">
                  <Compass className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="font-display font-bold text-xl">Wanderlust</span>
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Making travel dreams come true since 2020. Your adventure awaits.
              </p>
            </div>
            
            <div>
              <h4 className="font-display font-bold mb-4">Explore</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li><a href="#destinations" className="hover:text-primary transition-colors">Destinations</a></li>
                <li><Link to="/travel" className="hover:text-primary transition-colors">Adventures</Link></li>
                <li><Link to="/wellness" className="hover:text-primary transition-colors">Wellness</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-display font-bold mb-4">Company</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li><Link to="/about" className="hover:text-primary transition-colors">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-primary transition-colors">Contact</Link></li>
                <li><Link to="/authors" className="hover:text-primary transition-colors">Team</Link></li>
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
            <div className="flex items-center gap-4">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </footer>

      {/* Destination Detail Modal */}
      <Dialog open={!!selectedDestination} onOpenChange={() => setSelectedDestination(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0 bg-card border-border">
          {selectedDestination && (
            <>
              {/* Hero Image */}
              <div className="relative h-64 md:h-80 w-full">
                <img 
                  src={selectedDestination.image} 
                  alt={selectedDestination.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className={`absolute top-4 left-4 px-4 py-1.5 rounded-full bg-gradient-to-r ${selectedDestination.color} text-white text-xs font-bold`}>
                  {selectedDestination.tag}
                </div>
                <div className="absolute top-4 right-12 flex gap-2">
                  <motion.button 
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors"
                  >
                    <Heart className="w-5 h-5" />
                  </motion.button>
                  <motion.button 
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors"
                  >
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

              {/* Content */}
              <div className="p-6 md:p-8 space-y-6">
                {/* Quick Info */}
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm font-medium">{selectedDestination.duration}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 text-secondary-foreground">
                    <Users className="w-4 h-4" />
                    <span className="text-sm font-medium">{selectedDestination.groupSize}</span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h3 className="font-display font-bold text-lg mb-2">About This Trip</h3>
                  <p className="text-muted-foreground leading-relaxed">{selectedDestination.description}</p>
                </div>

                {/* Highlights */}
                <div>
                  <h3 className="font-display font-bold text-lg mb-3">Trip Highlights</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedDestination.highlights.map((highlight, i) => (
                      <div key={i} className="flex items-center gap-2 text-foreground">
                        <div className="w-2 h-2 rounded-full gradient-primary" />
                        <span className="text-sm">{highlight}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Amenities */}
                <div>
                  <h3 className="font-display font-bold text-lg mb-3">What's Included</h3>
                  <div className="flex flex-wrap gap-3">
                    {selectedDestination.amenities.map((amenity, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/50 text-sm">
                        {amenity.includes("WiFi") && <Wifi className="w-4 h-4 text-primary" />}
                        {amenity.includes("Breakfast") && <Coffee className="w-4 h-4 text-primary" />}
                        {amenity.includes("Transfer") && <Car className="w-4 h-4 text-primary" />}
                        {amenity.includes("Ski") && <Mountain className="w-4 h-4 text-primary" />}
                        {amenity.includes("Guide") && <Users className="w-4 h-4 text-primary" />}
                        {amenity.includes("Lodge") && <Shield className="w-4 h-4 text-primary" />}
                        {amenity.includes("Wine") && <Coffee className="w-4 h-4 text-primary" />}
                        {amenity.includes("Cruise") && <Plane className="w-4 h-4 text-primary" />}
                        {amenity.includes("Villa") && <Shield className="w-4 h-4 text-primary" />}
                        {amenity.includes("JR") && <Car className="w-4 h-4 text-primary" />}
                        {amenity.includes("Tea") && <Coffee className="w-4 h-4 text-primary" />}
                        {amenity.includes("Local") && <Users className="w-4 h-4 text-primary" />}
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reviews */}
                <div>
                  <h3 className="font-display font-bold text-lg mb-3">Recent Reviews</h3>
                  <div className="space-y-4">
                    {selectedDestination.reviews.map((review, i) => (
                      <div key={i} className="p-4 rounded-2xl bg-muted/30 border border-border/50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold">{review.name}</span>
                          <div className="flex gap-0.5">
                            {[...Array(review.rating)].map((_, j) => (
                              <Star key={j} className="w-4 h-4 fill-secondary text-secondary" />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Booking Form Toggle */}
                <AnimatePresence mode="wait">
                  {!showBookingForm ? (
                    <motion.div
                      key="cta-buttons"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="flex flex-col sm:flex-row gap-4 pt-4"
                    >
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowBookingForm(true)}
                        className="flex-1 px-8 py-4 rounded-full gradient-primary text-primary-foreground font-bold text-lg shadow-glow"
                      >
                        Book Now
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="px-8 py-4 rounded-full border-2 border-primary text-primary font-bold text-lg hover:bg-primary/10 transition-colors"
                      >
                        Contact Us
                      </motion.button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="booking-form"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="pt-4 space-y-6 border-t border-border"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display font-bold text-xl">Book Your Trip</h3>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => setShowBookingForm(false)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <X className="w-5 h-5" />
                        </motion.button>
                      </div>

                      {/* Date Pickers */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Departure Date</label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                className={cn(
                                  "w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-border bg-background text-left hover:border-primary transition-colors",
                                  !travelDate && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="w-4 h-4" />
                                {travelDate ? format(travelDate, "PPP") : "Select date"}
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 bg-popover border-border" align="start">
                              <Calendar
                                mode="single"
                                selected={travelDate}
                                onSelect={setTravelDate}
                                disabled={(date) => date < new Date()}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-medium">Return Date</label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                className={cn(
                                  "w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-border bg-background text-left hover:border-primary transition-colors",
                                  !returnDate && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="w-4 h-4" />
                                {returnDate ? format(returnDate, "PPP") : "Select date"}
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 bg-popover border-border" align="start">
                              <Calendar
                                mode="single"
                                selected={returnDate}
                                onSelect={setReturnDate}
                                disabled={(date) => date < (travelDate || new Date())}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                        </div>
                      </div>

                      {/* Travelers Count */}
                      <div className="space-y-3">
                        <label className="text-sm font-medium">Travelers</label>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-background">
                            <span className="text-sm">Adults</span>
                            <div className="flex items-center gap-3">
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => setTravelers(prev => ({ ...prev, adults: Math.max(1, prev.adults - 1) }))}
                                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 transition-colors"
                              >
                                <Minus className="w-4 h-4" />
                              </motion.button>
                              <span className="font-bold w-6 text-center">{travelers.adults}</span>
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => setTravelers(prev => ({ ...prev, adults: Math.min(10, prev.adults + 1) }))}
                                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 transition-colors"
                              >
                                <Plus className="w-4 h-4" />
                              </motion.button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-background">
                            <span className="text-sm">Children</span>
                            <div className="flex items-center gap-3">
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => setTravelers(prev => ({ ...prev, children: Math.max(0, prev.children - 1) }))}
                                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 transition-colors"
                              >
                                <Minus className="w-4 h-4" />
                              </motion.button>
                              <span className="font-bold w-6 text-center">{travelers.children}</span>
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => setTravelers(prev => ({ ...prev, children: Math.min(10, prev.children + 1) }))}
                                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 transition-colors"
                              >
                                <Plus className="w-4 h-4" />
                              </motion.button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Trip Extras */}
                      <div className="space-y-3">
                        <label className="text-sm font-medium">Customize Your Trip</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {extraOptions.map((option) => (
                            <motion.button
                              key={option.id}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => toggleExtra(option.id)}
                              className={cn(
                                "flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left",
                                extras.includes(option.id)
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-primary/50"
                              )}
                            >
                              <div className={cn(
                                "w-10 h-10 rounded-xl flex items-center justify-center",
                                extras.includes(option.id) ? "gradient-primary" : "bg-muted"
                              )}>
                                <option.icon className={cn(
                                  "w-5 h-5",
                                  extras.includes(option.id) ? "text-primary-foreground" : "text-muted-foreground"
                                )} />
                              </div>
                              <div className="flex-1">
                                <div className="font-medium text-sm">{option.label}</div>
                                <div className="text-xs text-muted-foreground">+${option.price}</div>
                              </div>
                              {extras.includes(option.id) && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="w-6 h-6 rounded-full gradient-primary flex items-center justify-center"
                                >
                                  <Check className="w-4 h-4 text-primary-foreground" />
                                </motion.div>
                              )}
                            </motion.button>
                          ))}
                        </div>
                      </div>

                      {/* Email & Name */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Your Email *</label>
                          <input
                            type="email"
                            value={bookingEmail}
                            onChange={(e) => setBookingEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Your Name</label>
                          <input
                            type="text"
                            value={bookingName}
                            onChange={(e) => setBookingName(e.target.value)}
                            placeholder="John Doe"
                            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                        </div>
                      </div>

                      {/* Total & Book */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-muted/50 border border-border">
                        <div>
                          <div className="text-sm text-muted-foreground">Estimated Total</div>
                          <div className="font-display font-bold text-3xl text-gradient">${calculateTotal().toLocaleString()}</div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleConfirmBooking}
                          disabled={bookingLoading}
                          className="w-full sm:w-auto px-8 py-4 rounded-full gradient-primary text-primary-foreground font-bold text-lg shadow-glow disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {bookingLoading ? (
                            <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          ) : (
                            "Confirm Booking"
                          )}
                        </motion.button>
                      </div>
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