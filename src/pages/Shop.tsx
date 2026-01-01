import { useState } from "react";
import { motion } from "framer-motion";
import { ShoppingBag, Star, Filter, Search, Heart, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import { PageTransition } from "@/components/PageTransition";

const products = [
  {
    id: 1,
    name: "Travel Backpack Pro",
    price: 129,
    originalPrice: 169,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600",
    rating: 4.8,
    reviews: 234,
    category: "Bags",
  },
  {
    id: 2,
    name: "Portable Power Bank 20000mAh",
    price: 49,
    image: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=600",
    rating: 4.6,
    reviews: 567,
    category: "Electronics",
  },
  {
    id: 3,
    name: "Noise Cancelling Headphones",
    price: 199,
    originalPrice: 249,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
    rating: 4.9,
    reviews: 1023,
    category: "Electronics",
  },
  {
    id: 4,
    name: "Travel Neck Pillow",
    price: 35,
    image: "https://images.unsplash.com/photo-1520923179278-cf6de52a3c6f?w=600",
    rating: 4.5,
    reviews: 412,
    category: "Comfort",
  },
  {
    id: 5,
    name: "Waterproof Camera Case",
    price: 79,
    image: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600",
    rating: 4.7,
    reviews: 189,
    category: "Accessories",
  },
  {
    id: 6,
    name: "Compact Travel Umbrella",
    price: 25,
    image: "https://images.unsplash.com/photo-1534309466160-70b22cc6252c?w=600",
    rating: 4.4,
    reviews: 321,
    category: "Accessories",
  },
];

const categories = ["All", "Bags", "Electronics", "Comfort", "Accessories"];

const Shop = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = products.filter((product) => {
    const matchesCategory = selectedCategory === "All" || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />
        
        {/* Hero Section */}
        <section className="pt-32 pb-16 px-6">
          <div className="max-w-7xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6"
            >
              <ShoppingBag className="w-4 h-4" />
              Travel Essentials Store
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-display text-4xl md:text-6xl font-bold text-foreground mb-6"
            >
              Gear Up for Your <br />
              <span className="text-gradient">Next Adventure</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg text-muted-foreground max-w-2xl mx-auto"
            >
              Premium travel accessories designed for explorers. Quality products to make your journey comfortable and memorable.
            </motion.p>
          </div>
        </section>

        {/* Filters */}
        <section className="px-6 pb-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              {/* Search */}
              <div className="relative w-full md:w-80">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              {/* Categories */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
                <Filter className="w-5 h-5 text-muted-foreground" />
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                      selectedCategory === category
                        ? "gradient-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="px-6 pb-20">
          <div className="max-w-7xl mx-auto">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-all"
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <button className="absolute top-3 right-3 w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center hover:bg-pink-500 hover:text-white transition-colors">
                      <Heart className="w-5 h-5" />
                    </button>
                    {product.originalPrice && (
                      <div className="absolute top-3 left-3 px-3 py-1 bg-destructive text-destructive-foreground text-sm font-medium rounded-full">
                        Sale
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <span className="text-xs text-primary font-medium">{product.category}</span>
                    <h3 className="font-display font-semibold text-lg text-foreground mt-1 mb-2">
                      {product.name}
                    </h3>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                        <span className="font-medium text-sm">{product.rating}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">({product.reviews} reviews)</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xl text-foreground">${product.price}</span>
                        {product.originalPrice && (
                          <span className="text-sm text-muted-foreground line-through">
                            ${product.originalPrice}
                          </span>
                        )}
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-4 py-2 rounded-full gradient-primary text-primary-foreground text-sm font-medium"
                      >
                        Add to Cart
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-16">
                <ShoppingBag className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-display font-bold text-xl text-foreground mb-2">No products found</h3>
                <p className="text-muted-foreground">Try adjusting your search or filter</p>
              </div>
            )}
          </div>
        </section>

        {/* CTA */}
        <section className="px-6 pb-20">
          <div className="max-w-4xl mx-auto bg-card border border-border rounded-3xl p-8 md:p-12 text-center">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-4">
              Join Our Explorer Club
            </h2>
            <p className="text-muted-foreground mb-6">
              Get exclusive discounts, early access to new products, and travel tips delivered to your inbox.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-3 rounded-xl gradient-primary text-primary-foreground font-medium flex items-center justify-center gap-2"
              >
                Subscribe <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
};

export default Shop;
