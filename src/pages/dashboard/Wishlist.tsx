import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, MapPin, Star, ArrowRight, Trash2, Plus, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface WishlistItem {
  id: string;
  destination_name: string;
  destination_image: string | null;
  rating: number;
  price_from: number;
  location: string | null;
  created_at: string;
}

// Sample destinations to add
const sampleDestinations = [
  { name: "Maldives", image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800", rating: 4.9, priceFrom: 2500, location: "South Asia" },
  { name: "Swiss Alps", image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800", rating: 4.8, priceFrom: 1800, location: "Europe" },
  { name: "Tokyo, Japan", image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800", rating: 4.7, priceFrom: 1500, location: "East Asia" },
  { name: "Santorini, Greece", image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800", rating: 4.9, priceFrom: 2000, location: "Europe" },
  { name: "Bali, Indonesia", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800", rating: 4.6, priceFrom: 1200, location: "Southeast Asia" },
];

const Wishlist = () => {
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchWishlist = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("wishlist")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setWishlist(data || []);
    } catch (error: any) {
      toast.error("Failed to load wishlist");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  const addToWishlist = async (destination: typeof sampleDestinations[0]) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Please sign in to save destinations");
        return;
      }

      const { error } = await supabase.from("wishlist").insert({
        user_id: user.id,
        destination_name: destination.name,
        destination_image: destination.image,
        rating: destination.rating,
        price_from: destination.priceFrom,
        location: destination.location,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("Already in your wishlist");
        } else {
          throw error;
        }
        return;
      }

      toast.success(`${destination.name} added to wishlist!`);
      fetchWishlist();
      setShowAddModal(false);
    } catch (error: any) {
      toast.error("Failed to add destination");
    }
  };

  const removeFromWishlist = async (id: string) => {
    setRemoving(id);
    try {
      const { error } = await supabase.from("wishlist").delete().eq("id", id);
      if (error) throw error;
      
      setWishlist(prev => prev.filter(item => item.id !== id));
      toast.success("Removed from wishlist");
    } catch (error: any) {
      toast.error("Failed to remove destination");
    } finally {
      setRemoving(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground mb-1">Wishlist</h1>
          <p className="text-muted-foreground">Destinations you're dreaming about</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-full gradient-primary text-primary-foreground font-medium"
        >
          <Plus className="w-4 h-4" /> Add Destination
        </motion.button>
      </div>

      {wishlist.length === 0 ? (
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
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full gradient-primary text-primary-foreground font-bold shadow-glow"
          >
            Add Destinations <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {wishlist.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.1 }}
                className="group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={item.destination_image || "https://images.unsplash.com/photo-1488085061387-422e29b40080?w=800"}
                    alt={item.destination_name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <button
                    onClick={() => removeFromWishlist(item.id)}
                    disabled={removing === item.id}
                    className="absolute top-3 right-3 w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center hover:bg-destructive hover:text-white transition-colors"
                  >
                    {removing === item.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Trash2 className="w-5 h-5" />
                    )}
                  </button>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-display font-semibold text-lg text-foreground flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" />
                      {item.destination_name}
                    </h3>
                    <div className="flex items-center gap-1 text-sm">
                      <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                      <span className="font-medium">{item.rating}</span>
                    </div>
                  </div>
                  {item.location && (
                    <p className="text-sm text-muted-foreground mb-2">{item.location}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      From <span className="font-bold text-foreground">${item.price_from?.toLocaleString()}</span>
                    </p>
                    <Link to="/#destinations">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-4 py-2 rounded-full gradient-primary text-primary-foreground text-sm font-medium"
                      >
                        Book Now
                      </motion.button>
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add Destination Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            >
              <h2 className="font-display font-bold text-xl text-foreground mb-4">Add to Wishlist</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {sampleDestinations.map((dest) => (
                  <motion.div
                    key={dest.name}
                    whileHover={{ scale: 1.02 }}
                    className="flex items-center gap-4 p-3 bg-muted/50 rounded-xl cursor-pointer hover:bg-muted transition-colors"
                    onClick={() => addToWishlist(dest)}
                  >
                    <img
                      src={dest.image}
                      alt={dest.name}
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <h4 className="font-medium text-foreground">{dest.name}</h4>
                      <p className="text-sm text-muted-foreground">{dest.location}</p>
                      <p className="text-sm font-medium text-primary">From ${dest.priceFrom}</p>
                    </div>
                    <Plus className="w-5 h-5 text-primary" />
                  </motion.div>
                ))}
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="mt-4 w-full py-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Wishlist;
