import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, MessageCircle, Heart, Share2, Bookmark, Camera, MapPin, TrendingUp, Award, Send, X, Loader2, Image as ImageIcon, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import { PageTransition } from "@/components/PageTransition";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { SecureAvatarImage } from "@/components/SecureAvatarImage";

interface Profile {
  full_name: string | null;
  avatar_url: string | null;
}

interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  location: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  profile?: Profile;
}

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
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  
  // Create post state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [postContent, setPostContent] = useState("");
  const [postLocation, setPostLocation] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchUser();
    fetchPosts();
  }, []);

  const fetchUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    
    if (user) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      setProfile(profileData);
    }
  };

  const fetchPosts = async () => {
    try {
      // Fetch posts
      const { data: postsData, error: postsError } = await supabase
        .from("community_posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);

      if (postsError) throw postsError;

      // Fetch profiles for all unique user_ids
      const userIds = [...new Set(postsData?.map(p => p.user_id) || [])];
      
      let profilesMap: Record<string, Profile> = {};
      
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("user_id, full_name, avatar_url")
          .in("user_id", userIds);
        
        profilesData?.forEach(p => {
          profilesMap[p.user_id] = { full_name: p.full_name, avatar_url: p.avatar_url };
        });
      }

      // Combine posts with profiles
      const postsWithProfiles = postsData?.map(post => ({
        ...post,
        profile: profilesMap[post.user_id] || null
      })) || [];

      setPosts(postsWithProfiles);
    } catch (error: any) {
      console.error("Error fetching posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be less than 5MB");
        return;
      }
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const uploadImage = async (file: File, userId: string): Promise<string | null> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from("community-images")
      .upload(fileName, file);

    if (uploadError) {
      console.error("Upload error:", uploadError);
      throw uploadError;
    }

    const { data: { publicUrl } } = supabase.storage
      .from("community-images")
      .getPublicUrl(fileName);

    return publicUrl;
  };

  const handleCreatePost = async () => {
    if (!user) {
      toast.error("Please sign in to create a post");
      return;
    }

    if (!postContent.trim()) {
      toast.error("Please write something");
      return;
    }

    setCreating(true);
    try {
      let imageUrl = null;

      if (selectedImage) {
        imageUrl = await uploadImage(selectedImage, user.id);
      }

      const { error } = await supabase.from("community_posts").insert({
        user_id: user.id,
        content: postContent.trim(),
        location: postLocation.trim() || null,
        image_url: imageUrl,
      });

      if (error) throw error;

      toast.success("Post created successfully!");
      setPostContent("");
      setPostLocation("");
      removeImage();
      setShowCreateModal(false);
      fetchPosts();
    } catch (error: any) {
      console.error("Error creating post:", error);
      toast.error("Failed to create post");
    } finally {
      setCreating(false);
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const handleDeletePost = async (postId: string, imageUrl: string | null) => {
    if (!user) return;
    
    try {
      // Delete the image from storage if exists
      if (imageUrl) {
        const path = imageUrl.split("/community-images/")[1];
        if (path) {
          await supabase.storage.from("community-images").remove([path]);
        }
      }

      const { error } = await supabase
        .from("community_posts")
        .delete()
        .eq("id", postId)
        .eq("user_id", user.id);

      if (error) throw error;

      setPosts(posts.filter(p => p.id !== postId));
      toast.success("Post deleted");
    } catch (error: any) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
    }
  };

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
                    <SecureAvatarImage
                      src={profile?.avatar_url}
                      alt=""
                      className="w-12 h-12 rounded-full object-cover"
                      fallback={
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold">
                          {getInitials(profile?.full_name)}
                        </div>
                      }
                    />
                    <button
                      onClick={() => user ? setShowCreateModal(true) : toast.error("Please sign in to post")}
                      className="flex-1 bg-muted px-4 py-3 rounded-xl text-left text-muted-foreground hover:bg-muted/80 transition-colors"
                    >
                      Share your travel story...
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => user ? setShowCreateModal(true) : toast.error("Please sign in to post")}
                      className="p-3 rounded-xl gradient-primary text-primary-foreground"
                    >
                      <Camera className="w-5 h-5" />
                    </motion.button>
                  </div>
                </motion.div>

                {/* Loading State */}
                {loading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                )}

                {/* Posts */}
                {!loading && posts.length === 0 && (
                  <div className="bg-card border border-border rounded-2xl p-12 text-center">
                    <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-display font-bold text-xl text-foreground mb-2">No posts yet</h3>
                    <p className="text-muted-foreground mb-6">Be the first to share your travel story!</p>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => user ? setShowCreateModal(true) : toast.error("Please sign in to post")}
                      className="px-6 py-3 rounded-full gradient-primary text-primary-foreground font-medium"
                    >
                      Create First Post
                    </motion.button>
                  </div>
                )}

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
                        <SecureAvatarImage
                          src={post.profile?.avatar_url}
                          alt={post.profile?.full_name || "User"}
                          className="w-12 h-12 rounded-full object-cover"
                          fallback={
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold">
                              {getInitials(post.profile?.full_name)}
                            </div>
                          }
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">
                              {post.profile?.full_name || "Anonymous Traveler"}
                            </h4>
                          </div>
                          {post.location && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <MapPin className="w-3 h-3" />
                              {post.location}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                        </span>
                        {user?.id === post.user_id && (
                          <button
                            onClick={() => handleDeletePost(post.id, post.image_url)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="Delete post"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Post Image */}
                    {post.image_url && (
                      <img
                        src={post.image_url}
                        alt="Post"
                        className="w-full h-80 object-cover"
                      />
                    )}

                    {/* Post Actions */}
                    <div className="p-4">
                      <p className="text-foreground mb-4">{post.content}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <button className="flex items-center gap-2 text-muted-foreground hover:text-pink-500 transition-colors">
                            <Heart className="w-6 h-6" />
                            <span className="font-medium">{post.likes_count}</span>
                          </button>
                          <button className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                            <MessageCircle className="w-6 h-6" />
                            <span className="font-medium">{post.comments_count}</span>
                          </button>
                          <button className="text-muted-foreground hover:text-primary transition-colors">
                            <Share2 className="w-6 h-6" />
                          </button>
                        </div>
                        <button className="text-muted-foreground hover:text-primary transition-colors">
                          <Bookmark className="w-6 h-6" />
                        </button>
                      </div>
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
                  <a href="/auth">
                    <button className="w-full py-2.5 bg-background text-foreground rounded-xl font-medium hover:bg-background/90 transition-colors">
                      Create Account
                    </button>
                  </a>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* Create Post Modal */}
        <AnimatePresence>
          {showCreateModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => !creating && setShowCreateModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card border border-border rounded-2xl p-6 max-w-lg w-full"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display font-bold text-xl text-foreground">Create Post</h2>
                  <button
                    onClick={() => !creating && setShowCreateModal(false)}
                    className="p-2 hover:bg-muted rounded-full transition-colors"
                    disabled={creating}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* User Info */}
                  <div className="flex items-center gap-3">
                    <SecureAvatarImage
                      src={profile?.avatar_url}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover"
                      fallback={
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold text-sm">
                          {getInitials(profile?.full_name)}
                        </div>
                      }
                    />
                    <span className="font-medium text-foreground">{profile?.full_name || "Anonymous"}</span>
                  </div>

                  {/* Content */}
                  <textarea
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Share your travel story..."
                    className="w-full h-32 bg-muted px-4 py-3 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                    disabled={creating}
                  />

                  {/* Location */}
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={postLocation}
                      onChange={(e) => setPostLocation(e.target.value)}
                      placeholder="Add location (optional)"
                      className="w-full pl-10 pr-4 py-3 bg-muted rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                      disabled={creating}
                    />
                  </div>

                  {/* Image Upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />

                  {imagePreview ? (
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-48 object-cover rounded-xl"
                      />
                      <button
                        onClick={removeImage}
                        disabled={creating}
                        className="absolute top-2 right-2 p-1.5 bg-background/80 backdrop-blur-sm rounded-full hover:bg-destructive hover:text-white transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={creating}
                      className="w-full py-8 border-2 border-dashed border-border rounded-xl flex flex-col items-center gap-2 hover:border-primary/50 transition-colors"
                    >
                      <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Click to add a photo</span>
                    </button>
                  )}

                  {/* Submit Button */}
                  <motion.button
                    whileHover={{ scale: creating ? 1 : 1.02 }}
                    whileTap={{ scale: creating ? 1 : 0.98 }}
                    onClick={handleCreatePost}
                    disabled={creating || !postContent.trim()}
                    className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {creating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Posting...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Share Post
                      </>
                    )}
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
};

export default Community;
