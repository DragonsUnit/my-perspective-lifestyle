import { useState } from "react";
import { motion } from "framer-motion";
import { Users, MessageCircle, Heart, Share2, Bookmark, Camera, MapPin, TrendingUp, Award, Send } from "lucide-react";
import Header from "@/components/Header";
import { PageTransition } from "@/components/PageTransition";

const posts = [
  {
    id: 1,
    user: {
      name: "Sarah Chen",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      location: "Bali, Indonesia",
      verified: true,
    },
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800",
    caption: "Found paradise in Ubud 🌴 The rice terraces are absolutely breathtaking. Day 5 of my solo adventure!",
    likes: 1234,
    comments: 89,
    timeAgo: "2 hours ago",
  },
  {
    id: 2,
    user: {
      name: "Marco Rodriguez",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
      location: "Santorini, Greece",
      verified: false,
    },
    image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800",
    caption: "Sunset watching in Oia. This view never gets old. Who else has this on their bucket list? 🇬🇷",
    likes: 2567,
    comments: 156,
    timeAgo: "5 hours ago",
  },
  {
    id: 3,
    user: {
      name: "Emma Johnson",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
      location: "Tokyo, Japan",
      verified: true,
    },
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800",
    caption: "Exploring the streets of Shibuya at night. The energy here is unmatched! 🗼✨",
    likes: 3421,
    comments: 234,
    timeAgo: "8 hours ago",
  },
];

const trendingDestinations = [
  { name: "Maldives", posts: "12.5K", image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=200" },
  { name: "Iceland", posts: "8.3K", image: "https://images.unsplash.com/photo-1476610182048-b716b8518aae?w=200" },
  { name: "Morocco", posts: "6.7K", image: "https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?w=200" },
];

const topTravelers = [
  { name: "Alex Turner", followers: "45.2K", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150", badge: "Explorer" },
  { name: "Lisa Park", followers: "38.1K", avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150", badge: "Adventurer" },
  { name: "James Wilson", followers: "32.8K", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150", badge: "Globetrotter" },
];

const Community = () => {
  const [activeTab, setActiveTab] = useState<"feed" | "discover" | "groups">("feed");

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />
        
        {/* Hero Section */}
        <section className="pt-32 pb-8 px-6">
          <div className="max-w-7xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6"
            >
              <Users className="w-4 h-4" />
              Travel Community
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-display text-4xl md:text-6xl font-bold text-foreground mb-6"
            >
              Connect with <br />
              <span className="text-gradient">Fellow Travelers</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg text-muted-foreground max-w-2xl mx-auto"
            >
              Share your adventures, discover hidden gems, and connect with a global community of travel enthusiasts.
            </motion.p>
          </div>
        </section>

        {/* Tabs */}
        <section className="px-6 pb-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-center gap-2 bg-muted p-1 rounded-xl w-fit mx-auto">
              {[
                { id: "feed", label: "Feed", icon: MessageCircle },
                { id: "discover", label: "Discover", icon: TrendingUp },
                { id: "groups", label: "Groups", icon: Users },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="px-6 pb-20">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Feed */}
              <div className="lg:col-span-2 space-y-6">
                {/* Create Post */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card border border-border rounded-2xl p-5"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold">
                      Y
                    </div>
                    <input
                      type="text"
                      placeholder="Share your travel story..."
                      className="flex-1 bg-muted px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="p-3 rounded-xl gradient-primary text-primary-foreground"
                    >
                      <Camera className="w-5 h-5" />
                    </motion.button>
                  </div>
                </motion.div>

                {/* Posts */}
                {posts.map((post, index) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-card border border-border rounded-2xl overflow-hidden"
                  >
                    {/* Post Header */}
                    <div className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={post.user.avatar}
                          alt={post.user.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{post.user.name}</h4>
                            {post.user.verified && (
                              <Award className="w-4 h-4 text-primary" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MapPin className="w-3 h-3" />
                            {post.user.location}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm text-muted-foreground">{post.timeAgo}</span>
                    </div>

                    {/* Post Image */}
                    <img
                      src={post.image}
                      alt="Post"
                      className="w-full h-80 object-cover"
                    />

                    {/* Post Actions */}
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <button className="flex items-center gap-2 text-muted-foreground hover:text-pink-500 transition-colors">
                            <Heart className="w-6 h-6" />
                            <span className="font-medium">{post.likes.toLocaleString()}</span>
                          </button>
                          <button className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                            <MessageCircle className="w-6 h-6" />
                            <span className="font-medium">{post.comments}</span>
                          </button>
                          <button className="text-muted-foreground hover:text-primary transition-colors">
                            <Share2 className="w-6 h-6" />
                          </button>
                        </div>
                        <button className="text-muted-foreground hover:text-primary transition-colors">
                          <Bookmark className="w-6 h-6" />
                        </button>
                      </div>
                      <p className="text-foreground">{post.caption}</p>
                    </div>

                    {/* Comment Input */}
                    <div className="px-4 pb-4 flex items-center gap-3">
                      <input
                        type="text"
                        placeholder="Add a comment..."
                        className="flex-1 bg-muted px-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                      <button className="text-primary hover:text-primary/80 transition-colors">
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Trending Destinations */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-card border border-border rounded-2xl p-5"
                >
                  <h3 className="font-display font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Trending Destinations
                  </h3>
                  <div className="space-y-4">
                    {trendingDestinations.map((dest, index) => (
                      <div key={dest.name} className="flex items-center gap-3">
                        <span className="text-lg font-bold text-muted-foreground w-6">{index + 1}</span>
                        <img
                          src={dest.image}
                          alt={dest.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium text-foreground">{dest.name}</h4>
                          <p className="text-sm text-muted-foreground">{dest.posts} posts</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Top Travelers */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-card border border-border rounded-2xl p-5"
                >
                  <h3 className="font-display font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                    <Award className="w-5 h-5 text-primary" />
                    Top Travelers
                  </h3>
                  <div className="space-y-4">
                    {topTravelers.map((traveler) => (
                      <div key={traveler.name} className="flex items-center gap-3">
                        <img
                          src={traveler.avatar}
                          alt={traveler.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium text-foreground">{traveler.name}</h4>
                          <div className="flex items-center gap-2">
                            <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                              {traveler.badge}
                            </span>
                            <span className="text-sm text-muted-foreground">{traveler.followers}</span>
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="px-3 py-1.5 rounded-full border border-primary text-primary text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          Follow
                        </motion.button>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Join CTA */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="gradient-primary rounded-2xl p-6 text-center"
                >
                  <Users className="w-12 h-12 text-primary-foreground mx-auto mb-3" />
                  <h3 className="font-display font-bold text-lg text-primary-foreground mb-2">
                    Join 50K+ Travelers
                  </h3>
                  <p className="text-primary-foreground/80 text-sm mb-4">
                    Share stories, get inspired, and plan your next adventure together.
                  </p>
                  <button className="w-full py-2.5 bg-background text-foreground rounded-xl font-medium hover:bg-background/90 transition-colors">
                    Create Account
                  </button>
                </motion.div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
};

export default Community;
