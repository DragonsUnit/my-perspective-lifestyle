import { motion } from "framer-motion";
import { MapPin, Compass, Star, ArrowRight, Plane, Mountain, Palmtree, Camera } from "lucide-react";
import { Link } from "react-router-dom";

const fadeInUp = {
  initial: { opacity: 0, y: 40 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

const destinations = [
  {
    id: 1,
    name: "Bali, Indonesia",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
    rating: 4.9,
    price: "From $899",
    tag: "Tropical Paradise"
  },
  {
    id: 2,
    name: "Swiss Alps",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80",
    rating: 4.8,
    price: "From $1,299",
    tag: "Mountain Adventure"
  },
  {
    id: 3,
    name: "Santorini, Greece",
    image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800&q=80",
    rating: 4.9,
    price: "From $1,099",
    tag: "Island Escape"
  },
  {
    id: 4,
    name: "Tokyo, Japan",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80",
    rating: 4.7,
    price: "From $1,199",
    tag: "Cultural Experience"
  }
];

const features = [
  {
    icon: Plane,
    title: "Seamless Booking",
    description: "Book flights, hotels, and experiences all in one place with instant confirmation."
  },
  {
    icon: Mountain,
    title: "Curated Adventures",
    description: "Hand-picked destinations and experiences by our travel experts."
  },
  {
    icon: Palmtree,
    title: "24/7 Support",
    description: "Travel worry-free with round-the-clock customer support wherever you go."
  },
  {
    icon: Camera,
    title: "Local Guides",
    description: "Connect with local guides for authentic, off-the-beaten-path experiences."
  }
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navigation - Floating Pill Style */}
      <motion.nav 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="fixed top-6 left-0 right-0 z-50 flex justify-center px-4"
      >
        <div className="flex items-center gap-1 px-2 py-2 rounded-full bg-white/80 backdrop-blur-xl border border-primary/20 shadow-lg">
          <Link to="/" className="flex items-center gap-2 px-3">
            <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-primary">Wanderlust</span>
          </Link>
          
          <div className="hidden md:flex items-center ml-4">
            <a href="#" className="px-4 py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">Home</a>
            <a href="#destinations" className="px-4 py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">Destinations</a>
            <Link to="/wellness" className="px-4 py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">Wellness</Link>
            <Link to="/travel" className="px-4 py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">Travel</Link>
            <Link to="/about" className="px-4 py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">About</Link>
          </div>

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="ml-4 px-6 py-2.5 rounded-full bg-secondary text-secondary-foreground text-sm font-semibold hover:brightness-105 transition-all"
          >
            Join Now
          </motion.button>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20 px-6">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="floating-blob w-[600px] h-[600px] bg-primary -top-40 -right-40 animate-pulse-glow" />
          <div className="floating-blob w-[400px] h-[400px] bg-secondary -bottom-20 -left-20" style={{ animationDelay: '2s' }} />
          <div className="floating-blob w-[300px] h-[300px] bg-accent top-1/2 left-1/4" style={{ animationDelay: '4s' }} />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8"
            >
              <MapPin className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Explore 500+ Destinations</span>
            </motion.div>

            <h1 className="font-display font-extrabold text-5xl md:text-7xl lg:text-8xl leading-[1.1] mb-6">
              Discover Your
              <br />
              <span className="text-gradient">Next Adventure</span>
            </h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
            >
              From tropical beaches to mountain peaks, find your perfect escape. 
              Curated travel experiences that create memories lasting a lifetime.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="btn-primary flex items-center justify-center gap-2"
              >
                Explore Destinations
                <ArrowRight className="w-5 h-5" />
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="btn-secondary"
              >
                Plan Your Trip
              </motion.button>
            </motion.div>
          </motion.div>

          {/* Stats */}
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="mt-20 grid grid-cols-3 gap-8 max-w-xl mx-auto"
          >
            {[
              { value: "500+", label: "Destinations" },
              { value: "50K+", label: "Happy Travelers" },
              { value: "4.9", label: "Rating" }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="font-display font-bold text-3xl md:text-4xl text-primary">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Destinations Section */}
      <section id="destinations" className="py-24 px-6 gradient-fresh">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="text-center mb-16"
          >
            <motion.span 
              variants={fadeInUp}
              className="inline-block px-4 py-2 rounded-full bg-secondary/20 text-secondary-foreground text-sm font-medium mb-4"
            >
              Popular Destinations
            </motion.span>
            <motion.h2 
              variants={fadeInUp}
              className="font-display font-bold text-4xl md:text-5xl mb-4"
            >
              Trending Places to Visit
            </motion.h2>
            <motion.p 
              variants={fadeInUp}
              className="text-muted-foreground max-w-2xl mx-auto"
            >
              Explore our most sought-after destinations, handpicked by our travel experts for unforgettable experiences.
            </motion.p>
          </motion.div>

          <motion.div 
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {destinations.map((destination, index) => (
              <motion.div
                key={destination.id}
                variants={fadeInUp}
                whileHover={{ y: -10 }}
                className="group cursor-pointer"
              >
                <div className="card-tourism overflow-hidden">
                  <div className="relative h-56 -mx-6 -mt-6 mb-4 overflow-hidden">
                    <img 
                      src={destination.image} 
                      alt={destination.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-medium">
                      {destination.tag}
                    </div>
                  </div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display font-semibold text-lg mb-1">{destination.name}</h3>
                      <p className="text-primary font-semibold">{destination.price}</p>
                    </div>
                    <div className="flex items-center gap-1 text-sm">
                      <Star className="w-4 h-4 fill-secondary text-secondary" />
                      <span className="font-medium">{destination.rating}</span>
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
            className="text-center mt-12"
          >
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 text-primary font-semibold hover:gap-4 transition-all"
            >
              View All Destinations
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid lg:grid-cols-2 gap-16 items-center"
          >
            <div>
              <motion.span 
                variants={fadeInUp}
                className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4"
              >
                Why Choose Us
              </motion.span>
              <motion.h2 
                variants={fadeInUp}
                className="font-display font-bold text-4xl md:text-5xl mb-6"
              >
                Travel Made
                <br />
                <span className="text-gradient">Simple & Memorable</span>
              </motion.h2>
              <motion.p 
                variants={fadeInUp}
                className="text-muted-foreground text-lg mb-8"
              >
                We handle all the details so you can focus on what matters most – creating unforgettable memories with the people you love.
              </motion.p>
              
              <motion.div 
                variants={staggerContainer}
                className="space-y-6"
              >
                {features.map((feature, index) => (
                  <motion.div 
                    key={index}
                    variants={fadeInUp}
                    className="flex gap-4"
                  >
                    <div className="w-12 h-12 rounded-2xl gradient-hero flex items-center justify-center shrink-0">
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-lg mb-1">{feature.title}</h3>
                      <p className="text-muted-foreground">{feature.description}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>

            <motion.div 
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative"
            >
              <div className="relative aspect-[4/5] rounded-3xl overflow-hidden shadow-glow">
                <img 
                  src="https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=800&q=80"
                  alt="Beach paradise"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              </div>
              
              {/* Floating Card */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4 }}
                className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-4 shadow-soft"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center">
                    <Star className="w-6 h-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-2xl">4.9</div>
                    <div className="text-sm text-muted-foreground">50K+ Reviews</div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-5xl mx-auto"
        >
          <div className="relative gradient-hero rounded-[3rem] p-12 md:p-16 text-center overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
            
            <div className="relative z-10">
              <h2 className="font-display font-bold text-4xl md:text-5xl text-white mb-4">
                Ready for Your Next Adventure?
              </h2>
              <p className="text-white/80 text-lg max-w-xl mx-auto mb-8">
                Join thousands of travelers who have discovered their perfect destinations with us. 
                Start planning your dream trip today.
              </p>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-10 py-4 rounded-full bg-white text-primary font-semibold hover:shadow-lg transition-all"
              >
                Get Started Free
              </motion.button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-2 md:col-span-1">
              <Link to="/" className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-xl gradient-hero flex items-center justify-center">
                  <Compass className="w-6 h-6 text-white" />
                </div>
                <span className="font-display font-bold text-xl">Wanderlust</span>
              </Link>
              <p className="text-sm text-muted-foreground">
                Making travel dreams come true since 2020.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Explore</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#destinations" className="hover:text-primary transition-colors">Destinations</a></li>
                <li><Link to="/travel" className="hover:text-primary transition-colors">Adventures</Link></li>
                <li><Link to="/wellness" className="hover:text-primary transition-colors">Wellness</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/about" className="hover:text-primary transition-colors">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-primary transition-colors">Contact</Link></li>
                <li><Link to="/authors" className="hover:text-primary transition-colors">Team</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/privacy" className="hover:text-primary transition-colors">Privacy</Link></li>
                <li><Link to="/terms" className="hover:text-primary transition-colors">Terms</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-border text-center text-sm text-muted-foreground">
            <p>© 2025 Wanderlust. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;