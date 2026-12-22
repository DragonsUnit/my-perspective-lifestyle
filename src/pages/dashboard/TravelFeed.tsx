import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, MessageCircle, Send, Bookmark, MoreHorizontal, MapPin,
  Image as ImageIcon, Smile, Globe2, Sparkles, TrendingUp, Compass,
  Plus, Search, Camera, Music2, Plane, UserPlus, LogIn,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SecureAvatarPrimitiveImage as AvatarImage } from "@/components/SecureAvatarImage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";

interface Story {
  id: string; user: string; avatar: string; gradient: string; viewed?: boolean;
}
interface Comment { id: string; user: string; text: string; time: string; }
interface Post {
  id: string; user: string; handle: string; avatar: string; location: string;
  time: string; image: string; caption: string; tags: string[];
  baseLikes: number; comments: Comment[];
  music?: string;
  isOwn?: boolean;
}
interface SuggestedUser {
  id: string; name: string; handle: string; avatar: string; trips: number; mutual: number;
}

const seedStories: Story[] = [
  { id: "s1", user: "Aria K.",   avatar: "A", gradient: "from-pink-500 via-rose-500 to-orange-400" },
  { id: "s2", user: "Kenji",     avatar: "K", gradient: "from-violet-500 via-purple-500 to-fuchsia-500" },
  { id: "s3", user: "Lina",      avatar: "L", gradient: "from-amber-400 via-orange-500 to-rose-500" },
  { id: "s4", user: "Marco",     avatar: "M", gradient: "from-cyan-400 via-blue-500 to-indigo-600" },
  { id: "s5", user: "Sora",      avatar: "S", gradient: "from-emerald-400 via-teal-500 to-cyan-600" },
  { id: "s6", user: "Imani",     avatar: "I", gradient: "from-fuchsia-500 via-pink-500 to-rose-500" },
  { id: "s7", user: "Rui",       avatar: "R", gradient: "from-yellow-400 via-amber-500 to-orange-600" },
];

const seedPosts: Post[] = [
  {
    id: "seed-p1", user: "Aria Kawamoto", handle: "@aria.wanders", avatar: "A",
    location: "Kyoto, Japan", time: "2h",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80",
    caption: "Lost in the bamboo cathedral of Arashiyama. Light filtering through, world muted to whispers. 🎋",
    tags: ["#kyoto", "#slowtravel", "#japan"],
    baseLikes: 1284,
    comments: [
      { id: "c1", user: "Kenji", text: "This shot is unreal 🔥", time: "1h" },
      { id: "c2", user: "Lina", text: "Adding to my list immediately", time: "45m" },
    ],
    music: "Lo-fi Forest — Yumi",
  },
  {
    id: "seed-p2", user: "Marco Rivera", handle: "@marcoflies", avatar: "M",
    location: "Santorini, Greece", time: "5h",
    image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=1200&q=80",
    caption: "Blue hour in Oia. The kind of evening that rearranges your priorities.",
    tags: ["#santorini", "#greece", "#bluehour"],
    baseLikes: 3492,
    comments: [{ id: "c3", user: "Sora", text: "Stop, I'm booking flights 😩", time: "2h" }],
  },
  {
    id: "seed-p3", user: "Lina Osei", handle: "@linaonthego", avatar: "L",
    location: "Marrakech, Morocco", time: "1d",
    image: "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?w=1200&q=80",
    caption: "Souks at golden hour. Mint tea, leather, spice — every corner a different story.",
    tags: ["#marrakech", "#morocco", "#goldenhour"],
    baseLikes: 892,
    comments: [],
  },
  {
    id: "seed-p4", user: "Sora Nakamura", handle: "@sorascape", avatar: "S",
    location: "Patagonia, Chile", time: "1d",
    image: "https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?w=1200&q=80",
    caption: "Day 4 of the W trek. My legs are gone but my soul is full. 🏔️",
    tags: ["#patagonia", "#hiking", "#wtrek"],
    baseLikes: 2104,
    comments: [{ id: "c4", user: "Marco", text: "Legend.", time: "12h" }],
    music: "Wide Open — Nordic Skies",
  },
];

const suggested: SuggestedUser[] = [
  { id: "u1", name: "Imani Ade",   handle: "@imani.maps",   avatar: "I", trips: 24, mutual: 6 },
  { id: "u2", name: "Rui Tanaka",  handle: "@ruiroams",     avatar: "R", trips: 41, mutual: 12 },
  { id: "u3", name: "Hana Park",   handle: "@hanawanders",  avatar: "H", trips: 18, mutual: 3 },
];

const trendingTags = ["#solotravel", "#hiddengems", "#vanlife", "#kyoto2026", "#auroraseason", "#slowtravel"];

const timeAgo = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
};

export type FeedFilter = "trending" | "following" | "saved";

interface TravelFeedProps {
  filter?: FeedFilter;
}

const TravelFeed = ({ filter }: TravelFeedProps = {}) => {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<{ full_name: string | null; avatar_url: string | null } | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [postComments, setPostComments] = useState<Record<string, Comment[]>>({});
  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftCaption, setDraftCaption] = useState("");
  const [draftLocation, setDraftLocation] = useState("");
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const [following, setFollowing] = useState<Set<string>>(new Set());

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "You";
  const displayHandle = "@" + (user?.email?.split("@")[0] || "you");
  const displayAvatar = (profile?.full_name || user?.email || "Y").charAt(0).toUpperCase();

  // Load profile + persisted likes/saves/posts/comments
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLikedIds(new Set());
      setSavedIds(new Set());
      setUserPosts([]);
      setLikeCounts({});
      setPostComments({});
      return;
    }
    (async () => {
      const [{ data: prof }, { data: likes }, { data: saves }, { data: posts }, { data: allLikes }, { data: comments }] = await Promise.all([
        supabase.from("profiles").select("full_name, avatar_url").eq("user_id", user.id).maybeSingle(),
        supabase.from("feed_likes").select("post_id").eq("user_id", user.id),
        supabase.from("feed_saves").select("post_id").eq("user_id", user.id),
        supabase.from("feed_posts").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("feed_likes").select("post_id"),
        supabase.from("feed_comments").select("*").order("created_at", { ascending: true }).limit(500),
      ]);

      if (prof) setProfile(prof);
      setLikedIds(new Set((likes || []).map((l) => l.post_id)));
      setSavedIds(new Set((saves || []).map((s) => s.post_id)));

      const counts: Record<string, number> = {};
      (allLikes || []).forEach((l) => { counts[l.post_id] = (counts[l.post_id] || 0) + 1; });
      setLikeCounts(counts);

      // Group comments by post
      const grouped: Record<string, Comment[]> = {};
      // Need commenter names — fetch profiles in batch
      const commenterIds = [...new Set((comments || []).map((c: any) => c.user_id))];
      let nameMap: Record<string, string> = {};
      if (commenterIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, full_name, email")
          .in("user_id", commenterIds);
        (profs || []).forEach((p: any) => {
          nameMap[p.user_id] = p.full_name || p.email?.split("@")[0] || "Traveler";
        });
      }
      (comments || []).forEach((c: any) => {
        const list = grouped[c.post_id] || (grouped[c.post_id] = []);
        list.push({
          id: c.id,
          user: nameMap[c.user_id] || "Traveler",
          text: c.content,
          time: timeAgo(c.created_at),
        });
      });
      setPostComments(grouped);

      // Hydrate user posts
      const postUserIds = [...new Set((posts || []).map((p: any) => p.user_id))];
      let postNameMap: Record<string, { name: string; avatar: string }> = {};
      if (postUserIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, full_name, email, avatar_url")
          .in("user_id", postUserIds);
        (profs || []).forEach((p: any) => {
          const name = p.full_name || p.email?.split("@")[0] || "Traveler";
          postNameMap[p.user_id] = { name, avatar: name.charAt(0).toUpperCase() };
        });
      }
      const hydrated: Post[] = (posts || []).map((p: any) => {
        const meta = postNameMap[p.user_id] || { name: "Traveler", avatar: "T" };
        return {
          id: p.id,
          user: meta.name,
          handle: "@" + meta.name.toLowerCase().replace(/\s+/g, ""),
          avatar: meta.avatar,
          location: p.location || "Somewhere on Earth",
          time: timeAgo(p.created_at),
          image: p.image_url || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&q=80",
          caption: p.caption,
          tags: p.tags || [],
          baseLikes: 0,
          comments: [],
          music: p.music || undefined,
          isOwn: p.user_id === user.id,
        };
      });
      setUserPosts(hydrated);
    })();
  }, [user]);

  const allPosts = useMemo(() => {
    const combined = [...userPosts, ...seedPosts];
    if (!filter || filter === "trending") {
      // Trending: sort by live like count desc
      return [...combined].sort((a, b) => {
        const la = (a.baseLikes || 0) + (likeCounts[a.id] || 0);
        const lb = (b.baseLikes || 0) + (likeCounts[b.id] || 0);
        return lb - la;
      });
    }
    if (filter === "following") {
      // Following: own posts + posts the user has liked (proxy for "people you follow")
      return combined.filter((p) => p.isOwn || likedIds.has(p.id));
    }
    if (filter === "saved") {
      return combined.filter((p) => savedIds.has(p.id));
    }
    return combined;
  }, [userPosts, filter, likeCounts, likedIds, savedIds]);

  const requireAuth = (action: string): boolean => {
    if (!user) {
      toast.error(`Sign in to ${action}`);
      return false;
    }
    return true;
  };

  const toggleLike = async (id: string) => {
    if (!requireAuth("like posts")) return;
    const isLiked = likedIds.has(id);
    // Optimistic
    const nextLiked = new Set(likedIds);
    if (isLiked) nextLiked.delete(id); else nextLiked.add(id);
    setLikedIds(nextLiked);
    setLikeCounts((c) => ({ ...c, [id]: (c[id] || 0) + (isLiked ? -1 : 1) }));

    if (isLiked) {
      const { error } = await supabase.from("feed_likes").delete().eq("user_id", user!.id).eq("post_id", id);
      if (error) {
        setLikedIds(likedIds);
        toast.error("Couldn't remove like");
      }
    } else {
      const { error } = await supabase.from("feed_likes").insert({ user_id: user!.id, post_id: id });
      if (error) {
        setLikedIds(likedIds);
        toast.error("Couldn't like post");
      }
    }
  };

  const toggleSave = async (id: string) => {
    if (!requireAuth("save posts")) return;
    const isSaved = savedIds.has(id);
    const next = new Set(savedIds);
    if (isSaved) next.delete(id); else next.add(id);
    setSavedIds(next);

    if (isSaved) {
      await supabase.from("feed_saves").delete().eq("user_id", user!.id).eq("post_id", id);
      toast.message("Removed from saved");
    } else {
      const { error } = await supabase.from("feed_saves").insert({ user_id: user!.id, post_id: id });
      if (error) {
        setSavedIds(savedIds);
        toast.error("Couldn't save post");
      } else {
        toast.success("Saved to your collection");
      }
    }
  };

  const addComment = async (id: string) => {
    if (!requireAuth("comment")) return;
    const text = commentDraft[id]?.trim();
    if (!text) return;
    const { data, error } = await supabase
      .from("feed_comments")
      .insert({ user_id: user!.id, post_id: id, content: text })
      .select()
      .single();
    if (error) {
      toast.error("Couldn't post comment");
      return;
    }
    const newComment: Comment = {
      id: data.id,
      user: displayName,
      text,
      time: "now",
    };
    setPostComments((p) => ({ ...p, [id]: [...(p[id] || []), newComment] }));
    setCommentDraft({ ...commentDraft, [id]: "" });
  };

  const publishPost = async () => {
    if (!requireAuth("share a moment")) return;
    if (!draftCaption.trim()) { toast.error("Add a caption first"); return; }
    const { data, error } = await supabase
      .from("feed_posts")
      .insert({
        user_id: user!.id,
        caption: draftCaption,
        location: draftLocation || "Somewhere on Earth",
        image_url: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&q=80",
        tags: [],
      })
      .select()
      .single();

    if (error || !data) {
      toast.error("Couldn't share post");
      return;
    }

    const newPost: Post = {
      id: data.id,
      user: displayName,
      handle: displayHandle,
      avatar: displayAvatar,
      location: data.location,
      time: "now",
      image: data.image_url,
      caption: data.caption,
      tags: data.tags || [],
      baseLikes: 0,
      comments: [],
      isOwn: true,
    };
    setUserPosts((p) => [newPost, ...p]);
    setDraftCaption(""); setDraftLocation(""); setComposerOpen(false);
    toast.success("Post shared with your travel circle ✨");
  };

  const toggleFollow = (id: string, name: string) => {
    setFollowing((f) => {
      const n = new Set(f);
      if (n.has(id)) { n.delete(id); toast.message(`Unfollowed ${name}`); }
      else { n.add(id); toast.success(`Following ${name}`); }
      return n;
    });
  };

  return (
    <div className="w-full">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Wanderfeed
            </span>
            <Sparkles className="w-5 h-5 text-primary" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {user ? `Signed in as ${displayName}` : "Live moments from travelers around the world"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="rounded-full">
            <Search className="w-4 h-4" />
          </Button>
          {user ? (
            <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-full gap-2 bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity shadow-lg shadow-primary/25">
                  <Plus className="w-4 h-4" /> Share moment
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-primary" /> New post
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div className="aspect-video rounded-xl bg-gradient-to-br from-muted to-muted/50 border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:bg-muted transition-colors cursor-pointer">
                    <ImageIcon className="w-10 h-10 mb-2 opacity-50" />
                    <span className="text-xs">Tap to add photo or video</span>
                  </div>
                  <Textarea
                    value={draftCaption}
                    onChange={(e) => setDraftCaption(e.target.value)}
                    placeholder="What's the story behind this moment?"
                    rows={3}
                    className="resize-none"
                  />
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={draftLocation}
                      onChange={(e) => setDraftLocation(e.target.value)}
                      placeholder="Add location"
                      className="pl-9"
                    />
                  </div>
                  <Button onClick={publishPost} className="w-full">Share</Button>
                </div>
              </DialogContent>
            </Dialog>
          ) : (
            <Button asChild className="rounded-full gap-2">
              <Link to="/auth"><LogIn className="w-4 h-4" /> Sign in</Link>
            </Button>
          )}
        </div>
      </motion.div>

      {/* Auth notice */}
      {!user && !authLoading && (
        <Card className="border-primary/30 bg-primary/5 mb-6">
          <CardContent className="p-4 flex items-center gap-3">
            <LogIn className="w-5 h-5 text-primary shrink-0" />
            <div className="flex-1 text-sm">
              <p className="font-semibold text-foreground">Sign in to like, save, and share</p>
              <p className="text-xs text-muted-foreground">Your activity will be tied to your account.</p>
            </div>
            <Button asChild size="sm"><Link to="/auth">Sign in</Link></Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
        {/* Main column */}
        <div className="space-y-6 min-w-0">
          {/* Stories */}
          <Card className="border-border/50 overflow-hidden">
            <CardContent className="p-3">
              <ScrollArea className="w-full">
                <div className="flex items-center gap-3 pb-2">
                  {/* Your story */}
                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => user ? setComposerOpen(true) : toast.error("Sign in to share a story")}
                    className="flex flex-col items-center gap-1.5 shrink-0 group"
                  >
                    <div className="relative p-[2px] rounded-full bg-gradient-to-tr from-muted to-muted">
                      <div className="bg-background p-[2px] rounded-full">
                        <Avatar className="w-14 h-14">
                          {profile?.avatar_url ? (
                            <AvatarImage src={profile.avatar_url} alt={displayName} />
                          ) : null}
                          <AvatarFallback className="text-sm font-semibold bg-muted text-muted-foreground">
                            {displayAvatar}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <div className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-primary border-2 border-background flex items-center justify-center">
                        <Plus className="w-3 h-3 text-primary-foreground" />
                      </div>
                    </div>
                    <span className="text-[11px] text-muted-foreground max-w-[64px] truncate">
                      {user ? "Your story" : "Sign in"}
                    </span>
                  </motion.button>

                  {seedStories.map((s, i) => (
                    <motion.button
                      key={s.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: (i + 1) * 0.04 }}
                      onClick={() => setActiveStory(s)}
                      className="flex flex-col items-center gap-1.5 shrink-0 group"
                    >
                      <div className={`relative p-[2px] rounded-full bg-gradient-to-tr ${s.gradient} hover:scale-105 transition-transform`}>
                        <div className="bg-background p-[2px] rounded-full">
                          <Avatar className="w-14 h-14">
                            <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-primary/20 to-accent/20 text-foreground">
                              {s.avatar}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                      </div>
                      <span className="text-[11px] text-muted-foreground max-w-[64px] truncate">{s.user}</span>
                    </motion.button>
                  ))}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Tabs defaultValue="for-you">
            <TabsList className="bg-muted/50 rounded-full p-1">
              <TabsTrigger value="for-you" className="rounded-full data-[state=active]:bg-background gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> For you
              </TabsTrigger>
              <TabsTrigger value="saved" className="rounded-full data-[state=active]:bg-background gap-1.5">
                <Bookmark className="w-3.5 h-3.5" /> Saved
              </TabsTrigger>
              <TabsTrigger value="nearby" className="rounded-full data-[state=active]:bg-background gap-1.5">
                <Globe2 className="w-3.5 h-3.5" /> Nearby
              </TabsTrigger>
            </TabsList>

            <TabsContent value="for-you" className="space-y-6 mt-4">
              <AnimatePresence>
                {allPosts.map((post, i) => {
                  const isLiked = likedIds.has(post.id);
                  const isSaved = savedIds.has(post.id);
                  const liveLikes = post.baseLikes + (likeCounts[post.id] || 0);
                  const liveComments = [...post.comments, ...(postComments[post.id] || [])];
                  return (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ delay: Math.min(i, 3) * 0.05 }}
                    >
                      <Card className="border-border/50 overflow-hidden hover:shadow-lg transition-shadow">
                        {/* Post header */}
                        <div className="flex items-center gap-3 p-4">
                          <div className="p-[2px] rounded-full bg-gradient-to-tr from-primary via-accent to-primary">
                            <div className="bg-background p-[1.5px] rounded-full">
                              <Avatar className="w-10 h-10">
                                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-foreground font-semibold">
                                  {post.avatar}
                                </AvatarFallback>
                              </Avatar>
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-sm font-semibold text-foreground truncate">{post.user}</p>
                              {post.isOwn && (
                                <Badge variant="secondary" className="text-[10px] h-4 px-1.5 bg-primary/10 text-primary border-0">You</Badge>
                              )}
                              <span className="text-muted-foreground text-xs">·</span>
                              <span className="text-xs text-muted-foreground">{post.time}</span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="w-3 h-3" />
                              <span className="truncate">{post.location}</span>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" className="rounded-full h-8 w-8">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* Image */}
                        <div className="relative aspect-[4/5] sm:aspect-[16/10] bg-muted overflow-hidden group">
                          <img
                            src={post.image}
                            alt={post.caption}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                            onDoubleClick={() => !isLiked && toggleLike(post.id)}
                          />
                          {post.music && (
                            <div className="absolute bottom-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-md border border-border/50">
                              <Music2 className="w-3 h-3 text-primary" />
                              <span className="text-[11px] font-medium text-foreground">{post.music}</span>
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost" size="icon"
                              className="rounded-full h-9 w-9 hover:bg-transparent"
                              onClick={() => toggleLike(post.id)}
                            >
                              <Heart className={`w-5 h-5 transition-all ${isLiked ? "fill-rose-500 text-rose-500 scale-110" : "text-foreground"}`} />
                            </Button>
                            <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 hover:bg-transparent">
                              <MessageCircle className="w-5 h-5 text-foreground" />
                            </Button>
                            <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 hover:bg-transparent">
                              <Send className="w-5 h-5 text-foreground" />
                            </Button>
                            <Button
                              variant="ghost" size="icon"
                              className="rounded-full h-9 w-9 ml-auto hover:bg-transparent"
                              onClick={() => toggleSave(post.id)}
                            >
                              <Bookmark className={`w-5 h-5 transition-all ${isSaved ? "fill-foreground text-foreground" : "text-foreground"}`} />
                            </Button>
                          </div>

                          <p className="text-sm font-semibold text-foreground">{liveLikes.toLocaleString()} likes</p>

                          <div className="text-sm text-foreground leading-relaxed">
                            <span className="font-semibold mr-1.5">{post.handle}</span>
                            <span className="text-muted-foreground">{post.caption}</span>
                          </div>

                          {post.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {post.tags.map((t) => (
                                <Badge key={t} variant="secondary" className="text-[11px] font-normal text-primary bg-primary/10 hover:bg-primary/20 border-0">
                                  {t}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {liveComments.length > 0 && (
                            <div className="pt-2 space-y-1.5 border-t border-border/50">
                              {liveComments.slice(-2).map((c) => (
                                <div key={c.id} className="text-sm">
                                  <span className="font-semibold text-foreground mr-1.5">{c.user}</span>
                                  <span className="text-muted-foreground">{c.text}</span>
                                </div>
                              ))}
                              {liveComments.length > 2 && (
                                <button className="text-xs text-muted-foreground hover:text-foreground">
                                  View all {liveComments.length} comments
                                </button>
                              )}
                            </div>
                          )}

                          {/* Comment input */}
                          <div className="flex items-center gap-2 pt-1">
                            <Smile className="w-4 h-4 text-muted-foreground shrink-0" />
                            <Input
                              value={commentDraft[post.id] || ""}
                              onChange={(e) => setCommentDraft({ ...commentDraft, [post.id]: e.target.value })}
                              onKeyDown={(e) => e.key === "Enter" && addComment(post.id)}
                              placeholder={user ? "Add a comment..." : "Sign in to comment"}
                              disabled={!user}
                              className="border-0 bg-transparent h-8 px-0 focus-visible:ring-0 text-sm"
                            />
                            {commentDraft[post.id]?.trim() && (
                              <Button variant="ghost" size="sm" onClick={() => addComment(post.id)} className="text-primary font-semibold h-7">
                                Post
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </TabsContent>

            <TabsContent value="saved" className="space-y-6 mt-4">
              {!user ? (
                <Card className="border-border/50">
                  <CardContent className="p-12 text-center">
                    <Bookmark className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">Sign in to view saved moments</p>
                    <Button asChild size="sm" className="mt-3"><Link to="/auth">Sign in</Link></Button>
                  </CardContent>
                </Card>
              ) : savedIds.size === 0 ? (
                <Card className="border-border/50">
                  <CardContent className="p-12 text-center">
                    <Bookmark className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">No saved moments yet</p>
                    <p className="text-xs text-muted-foreground mt-1">Tap the bookmark on any post to save it here</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {allPosts.filter((p) => savedIds.has(p.id)).map((p) => (
                    <div key={p.id} className="aspect-square rounded-lg overflow-hidden bg-muted">
                      <img src={p.image} alt={p.caption} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="nearby">
              <Card className="border-border/50">
                <CardContent className="p-12 text-center">
                  <Globe2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium text-foreground">No travelers near you right now</p>
                  <p className="text-xs text-muted-foreground mt-1">Enable location to find nearby moments</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right rail */}
        <aside className="hidden lg:block space-y-4">
          <Card className="border-border/50 sticky top-4">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="w-12 h-12">
                  {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} alt={displayName} /> : null}
                  <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground font-semibold">
                    {displayAvatar}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">{displayHandle} · {userPosts.length} posts</p>
                </div>
                <Button asChild variant="ghost" size="sm" className="text-xs text-primary font-semibold">
                  <Link to="/dashboard/profile">Edit</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Suggested for you</p>
                <button className="text-[11px] text-foreground font-semibold hover:text-muted-foreground">See all</button>
              </div>
              <div className="space-y-3">
                {suggested.map((u) => {
                  const isFollowing = following.has(u.id);
                  return (
                    <div key={u.id} className="flex items-center gap-3">
                      <div className="p-[1.5px] rounded-full bg-gradient-to-tr from-primary via-accent to-primary">
                        <div className="bg-background p-[1px] rounded-full">
                          <Avatar className="w-10 h-10">
                            <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-foreground text-xs font-semibold">
                              {u.avatar}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{u.name}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{u.trips} trips · {u.mutual} mutual</p>
                      </div>
                      <Button
                        size="sm" variant={isFollowing ? "outline" : "default"}
                        onClick={() => toggleFollow(u.id, u.name)}
                        className="h-7 text-[11px] gap-1 rounded-full"
                      >
                        {!isFollowing && <UserPlus className="w-3 h-3" />}
                        {isFollowing ? "Following" : "Follow"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-3.5 h-3.5 text-primary" />
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Trending</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {trendingTags.map((t) => (
                  <Badge
                    key={t}
                    variant="secondary"
                    className="text-[11px] font-normal cursor-pointer hover:bg-primary/10 hover:text-primary transition-colors"
                  >
                    {t}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-gradient-to-br from-primary/10 via-accent/5 to-transparent">
            <CardContent className="p-4">
              <Plane className="w-5 h-5 text-primary mb-2" />
              <p className="text-sm font-semibold text-foreground">Your next trip is in 12 days</p>
              <p className="text-xs text-muted-foreground mt-1">Want to invite friends to follow along?</p>
              <Button size="sm" variant="outline" className="mt-3 w-full text-xs">Invite followers</Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Story viewer */}
      <Dialog open={!!activeStory} onOpenChange={(o) => !o && setActiveStory(null)}>
        <DialogContent className="sm:max-w-sm p-0 overflow-hidden bg-transparent border-0 shadow-none">
          {activeStory && (
            <div className={`aspect-[9/16] rounded-2xl bg-gradient-to-br ${activeStory.gradient} relative overflow-hidden`}>
              <div className="absolute top-3 left-3 right-3 h-1 bg-white/30 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: "0%" }} animate={{ width: "100%" }}
                  transition={{ duration: 5, ease: "linear" }}
                  className="h-full bg-white"
                  onAnimationComplete={() => setActiveStory(null)}
                />
              </div>
              <div className="absolute top-7 left-3 flex items-center gap-2 z-10">
                <Avatar className="w-7 h-7 border-2 border-white">
                  <AvatarFallback className="text-xs bg-background text-foreground">{activeStory.avatar}</AvatarFallback>
                </Avatar>
                <span className="text-white text-sm font-semibold drop-shadow">{activeStory.user}</span>
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-16 h-16 text-white/80 drop-shadow-lg" />
              </div>
              <div className="absolute bottom-4 left-3 right-3 flex items-center gap-2">
                <Input
                  placeholder={user ? "Send a message..." : "Sign in to reply"}
                  disabled={!user}
                  className="bg-white/10 border-white/30 text-white placeholder:text-white/70 backdrop-blur-md rounded-full"
                />
                <Button size="icon" variant="ghost" className="rounded-full text-white hover:bg-white/20">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TravelFeed;
