import { motion, useScroll, useTransform } from "framer-motion";
import { MapPin, Compass, Star, ArrowRight, Plane, Mountain, Palmtree, Camera, ChevronDown, Globe, Users, Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useRef } from "react";

const fadeInUp = {
  initial: { opacity: 0, y: 60 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.15
    }
  }
};

const scaleIn = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
};

const destinations = [
  {
    id: 1,
    name: "Bali, Indonesia",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
    rating: 4.9,
    price: "From $899",
    tag: "Tropical Paradise",
    color: "from-primary to-accent"
  },
  {
    id: 2,
    name: "Swiss Alps",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80",
    rating: 4.8,
    price: "From $1,299",
    tag: "Mountain Adventure",
    color: "from-accent to-primary"
  },
  {
    id: 3,
    name: "Santorini, Greece",
    image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800&q=80",
    rating: 4.9,
    price: "From $1,099",
    tag: "Island Escape",
    color: "from-secondary to-accent"
  },
  {
    id: 4,
    name: "Tokyo, Japan",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80",
    rating: 4.7,
    price: "From $1,199",
    tag: "Cultural Journey",
    color: "from-primary to-secondary"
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

const Index = () => {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });
  
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navigation */}
      <motion.nav 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="fixed top-6 left-0 right-0 z-50 flex justify-center px-4"
      >
        <div className="flex items-center gap-1 px-3 py-2.5 rounded-full glass-strong shadow-elevated">
          <Link to="/" className="flex items-center gap-2.5 px-3">
            <motion.div 
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.6 }}
              className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-glow"
            >
              <Compass className="w-5 h-5 text-primary-foreground" />
            </motion.div>
            <span className="font-display font-bold text-lg text-foreground">Wanderlust</span>
          </Link>
          
          <div className="hidden md:flex items-center ml-6">
            {["Home", "Destinations", "Experiences", "About"].map((item) => (
              <motion.a 
                key={item}
                href={item === "Destinations" ? "#destinations" : item === "Home" ? "#" : `/${item.toLowerCase()}`}
                whileHover={{ y: -2 }}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors relative group"
              >
                {item}
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-primary group-hover:w-1/2 transition-all duration-300 rounded-full" />
              </motion.a>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-4">
            <ThemeToggle />
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-6 py-2.5 rounded-full gradient-warm text-secondary-foreground text-sm font-bold shadow-glow-secondary hover:shadow-lg transition-all"
            >
              Book Now
            </motion.button>
          </div>
        </div>
      </motion.nav>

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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass border-primary/30 mb-8"
            >
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-sm font-semibold text-primary">Explore 500+ Destinations Worldwide</span>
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
                whileHover={{ scale: 1.05, y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="px-10 py-4 rounded-full gradient-primary text-primary-foreground font-bold text-lg shadow-glow flex items-center justify-center gap-2 group"
              >
                Start Exploring
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05, y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="px-10 py-4 rounded-full glass text-foreground font-bold text-lg border-2 border-secondary/50 hover:border-secondary hover:shadow-glow-secondary transition-all"
              >
                Watch Video
              </motion.button>
            </motion.div>

            {/* Stats */}
            <motion.div 
              variants={fadeInUp}
              className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto"
            >
              {stats.map((stat, index) => (
                <motion.div 
                  key={index}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="glass rounded-2xl p-5 card-hover"
                >
                  <stat.icon className="w-6 h-6 text-primary mb-2 mx-auto" />
                  <div className="font-display font-bold text-2xl md:text-3xl text-gradient">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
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
                whileHover={{ y: -15 }}
                className="group cursor-pointer"
              >
                <div className="relative rounded-3xl overflow-hidden bg-card shadow-elevated card-hover">
                  <div className="relative h-72 overflow-hidden">
                    <motion.img 
                      src={destination.image} 
                      alt={destination.name}
                      className="w-full h-full object-cover"
                      whileHover={{ scale: 1.1 }}
                      transition={{ duration: 0.6 }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className={`absolute top-4 left-4 px-4 py-1.5 rounded-full bg-gradient-to-r ${destination.color} text-white text-xs font-bold`}>
                      {destination.tag}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="font-display font-bold text-xl text-white mb-1">{destination.name}</h3>
                      <div className="flex items-center justify-between">
                        <span className="text-white/90 font-semibold">{destination.price}</span>
                        <div className="flex items-center gap-1 text-white">
                          <Star className="w-4 h-4 fill-secondary text-secondary" />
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
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mt-16"
          >
            <motion.button 
              whileHover={{ scale: 1.05, gap: "1rem" }}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full glass text-primary font-bold text-lg border-2 border-primary/30 hover:border-primary hover:shadow-glow transition-all"
            >
              View All Destinations
              <ArrowRight className="w-5 h-5" />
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
                Why Wanderlust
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
            <p className="text-sm text-muted-foreground">© 2025 Wanderlust. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;