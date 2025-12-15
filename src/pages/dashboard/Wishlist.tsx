import { motion } from "framer-motion";
import { Heart, MapPin, Star, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

// Sample wishlist destinations (would normally come from database)
const wishlistItems = [
  {
    id: 1,
    name: "Maldives",
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800",
    rating: 4.9,
    priceFrom: 2500,
  },
  {
    id: 2,
    name: "Swiss Alps",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800",
    rating: 4.8,
    priceFrom: 1800,
  },
  {
    id: 3,
    name: "Tokyo, Japan",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800",
    rating: 4.7,
    priceFrom: 1500,
  },
];

const Wishlist = () => {
  const isEmpty = false; // Toggle to show empty state

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-foreground mb-1">Wishlist</h1>
        <p className="text-muted-foreground">Destinations you're dreaming about</p>
      </div>

      {isEmpty ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl p-12 text-center"
        >
          <div className="w-20 h-20 rounded-full bg-pink-500/10 flex items-center justify-center mx-auto mb-6">
            <Heart className="w-10 h-10 text-pink-500" />
          </div>
          <h3 className="font-display font-bold text-xl text-foreground mb-2">Your wishlist is empty</h3>
          <p className="text-muted-foreground mb-6">Start saving destinations you'd love to visit!</p>
          <Link to="/#destinations">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full gradient-primary text-primary-foreground font-bold shadow-glow"
            >
              Explore Destinations <ArrowRight className="w-4 h-4" />
            </motion.button>
          </Link>
        </motion.div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {wishlistItems.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <button className="absolute top-3 right-3 w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center hover:bg-pink-500 hover:text-white transition-colors">
                  <Heart className="w-5 h-5 fill-pink-500 text-pink-500" />
                </button>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-display font-semibold text-lg text-foreground flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    {item.name}
                  </h3>
                  <div className="flex items-center gap-1 text-sm">
                    <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                    <span className="font-medium">{item.rating}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    From <span className="font-bold text-foreground">${item.priceFrom.toLocaleString()}</span>
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-4 py-2 rounded-full gradient-primary text-primary-foreground text-sm font-medium"
                  >
                    Book Now
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
