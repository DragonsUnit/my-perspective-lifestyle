import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, MessageCircle, Send, Bookmark, MoreHorizontal, MapPin,
  Image as ImageIcon, Smile, Globe2, Sparkles, TrendingUp, Compass,
  Plus, Search, Camera, Music2, Plane, UserPlus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

interface Story {
  id: string; user: string; avatar: string; gradient: string; viewed?: boolean;
}
interface Comment { id: string; user: string; text: string; time: string; }
interface Post {
  id: string; user: string; handle: string; avatar: string; location: string;
  time: string; image: string; caption: string; tags: string[];
  likes: number; comments: Comment[]; saved: boolean; liked: boolean;
  music?: string;
}
interface SuggestedUser {
  id: string; name: string; handle: string; avatar: string; trips: number; mutual: number;
}

const seedStories: Story[] = [
  { id: "s0", user: "Your Story", avatar: "Y", gradient: "from-muted to-muted" },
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
    id: "p1", user: "Aria Kawamoto", handle: "@aria.wanders", avatar: "A",
    location: "Kyoto, Japan", time: "2h",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80",
    caption: "Lost in the bamboo cathedral of Arashiyama. Light filtering through, world muted to whispers. 🎋",
    tags: ["#kyoto", "#slowtravel", "#japan"],
    likes: 1284, liked: false, saved: false,
    comments: [
      { id: "c1", user: "Kenji", text: "This shot is unreal 🔥", time: "1h" },
      { id: "c2", user: "Lina", text: "Adding to my list immediately", time: "45m" },
    ],
    music: "Lo-fi Forest — Yumi",
  },
  {
    id: "p2", user: "Marco Rivera", handle: "@marcoflies", avatar: "M",
    location: "Santorini, Greece", time: "5h",
    image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=1200&q=80",
    caption: "Blue hour in Oia. The kind of evening that rearranges your priorities.",
    tags: ["#santorini", "#greece", "#bluehour"],
    likes: 3492, liked: true, saved: true,
    comments: [{ id: "c3", user: "Sora", text: "Stop, I'm booking flights 😩", time: "2h" }],
  },
  {
    id: "p3", user: "Lina Osei", handle: "@linaonthego", avatar: "L",
    location: "Marrakech, Morocco", time: "1d",
    image: "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?w=1200&q=80",
    caption: "Souks at golden hour. Mint tea, leather, spice — every corner a different story.",
    tags: ["#marrakech", "#morocco", "#goldenhour"],
    likes: 892, liked: false, saved: false,
    comments: [],
  },
  {
    id: "p4", user: "Sora Nakamura", handle: "@sorascape", avatar: "S",
    location: "Patagonia, Chile", time: "1d",
    image: "https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?w=1200&q=80",
    caption: "Day 4 of the W trek. My legs are gone but my soul is full. 🏔️",
    tags: ["#patagonia", "#hiking", "#wtrek"],
    likes: 2104, liked: false, saved: false,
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

const TravelFeed = () => {
  const [posts, setPosts] = useState<Post[]>(seedPosts);
  const [stories] = useState<Story[]>(seedStories);
  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftCaption, setDraftCaption] = useState("");
  const [draftLocation, setDraftLocation] = useState("");
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const [following, setFollowing] = useState<Set<string>>(new Set());

  const toggleLike = (id: string) => {
    setPosts((p) => p.map((x) => x.id === id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x));
  };
  const toggleSave = (id: string) => {
    setPosts((p) => p.map((x) => x.id === id ? { ...x, saved: !x.saved } : x));
    toast.success("Updated saved posts");
  };
  const addComment = (id: string) => {
    const text = commentDraft[id]?.trim();
    if (!text) return;
    setPosts((p) => p.map((x) => x.id === id ? {
      ...x, comments: [...x.comments, { id: Date.now().toString(), user: "You", text, time: "now" }],
    } : x));
    setCommentDraft({ ...commentDraft, [id]: "" });
  };
  const publishPost = () => {
    if (!draftCaption.trim()) { toast.error("Add a caption first"); return; }
    const newPost: Post = {
      id: Date.now().toString(),
      user: "You", handle: "@you", avatar: "Y",
      location: draftLocation || "Somewhere on Earth", time: "now",
      image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&q=80",
      caption: draftCaption, tags: [],
      likes: 0, comments: [], saved: false, liked: false,
    };
    setPosts([newPost, ...posts]);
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
    <div className="max-w-6xl mx-auto px-2 md:px-0">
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
          <p className="text-sm text-muted-foreground mt-1">Live moments from travelers around the world</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="rounded-full">
            <Search className="w-4 h-4" />
          </Button>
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
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
        {/* Main column */}
        <div className="space-y-6 min-w-0">
          {/* Stories */}
          <Card className="border-border/50 overflow-hidden">
            <CardContent className="p-3">
              <ScrollArea className="w-full">
                <div className="flex items-center gap-3 pb-2">
                  {stories.map((s, i) => (
                    <motion.button
                      key={s.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      onClick={() => i === 0 ? setComposerOpen(true) : setActiveStory(s)}
                      className="flex flex-col items-center gap-1.5 shrink-0 group"
                    >
                      <div className={`relative p-[2px] rounded-full bg-gradient-to-tr ${s.gradient} ${i === 0 ? "" : "hover:scale-105"} transition-transform`}>
                        <div className="bg-background p-[2px] rounded-full">
                          <Avatar className="w-14 h-14">
                            <AvatarFallback className={`text-sm font-semibold ${i === 0 ? "bg-muted text-muted-foreground" : "bg-gradient-to-br from-primary/20 to-accent/20 text-foreground"}`}>
                              {s.avatar}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        {i === 0 && (
                          <div className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-primary border-2 border-background flex items-center justify-center">
                            <Plus className="w-3 h-3 text-primary-foreground" />
                          </div>
                        )}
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
              <TabsTrigger value="following" className="rounded-full data-[state=active]:bg-background gap-1.5">
                <Compass className="w-3.5 h-3.5" /> Following
              </TabsTrigger>
              <TabsTrigger value="nearby" className="rounded-full data-[state=active]:bg-background gap-1.5">
                <Globe2 className="w-3.5 h-3.5" /> Nearby
              </TabsTrigger>
            </TabsList>

            <TabsContent value="for-you" className="space-y-6 mt-4">
              <AnimatePresence>
                {posts.map((post, i) => (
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
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-foreground truncate">{post.user}</p>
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
                          onDoubleClick={() => !post.liked && toggleLike(post.id)}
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
                            <Heart className={`w-5 h-5 transition-all ${post.liked ? "fill-rose-500 text-rose-500 scale-110" : "text-foreground"}`} />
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
                            <Bookmark className={`w-5 h-5 transition-all ${post.saved ? "fill-foreground text-foreground" : "text-foreground"}`} />
                          </Button>
                        </div>

                        <p className="text-sm font-semibold text-foreground">{post.likes.toLocaleString()} likes</p>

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

                        {post.comments.length > 0 && (
                          <div className="pt-2 space-y-1.5 border-t border-border/50">
                            {post.comments.slice(-2).map((c) => (
                              <div key={c.id} className="text-sm">
                                <span className="font-semibold text-foreground mr-1.5">{c.user}</span>
                                <span className="text-muted-foreground">{c.text}</span>
                              </div>
                            ))}
                            {post.comments.length > 2 && (
                              <button className="text-xs text-muted-foreground hover:text-foreground">
                                View all {post.comments.length} comments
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
                            placeholder="Add a comment..."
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
                ))}
              </AnimatePresence>
            </TabsContent>

            <TabsContent value="following">
              <Card className="border-border/50">
                <CardContent className="p-12 text-center">
                  <Compass className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium text-foreground">Follow travelers to see their moments here</p>
                  <p className="text-xs text-muted-foreground mt-1">Discover people in the suggestions panel</p>
                </CardContent>
              </Card>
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
                  <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground font-semibold">Y</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground truncate">You</p>
                  <p className="text-xs text-muted-foreground truncate">@you · 12 trips</p>
                </div>
                <Button variant="ghost" size="sm" className="text-xs text-primary font-semibold">Edit</Button>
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
                  placeholder="Send a message..."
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
