import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Share2, MapPin, Heart, MessageCircle, Link2, Copy, Users, Globe, Lock as LockIcon, Image, Send } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

interface SharedTrip {
  id: string;
  title: string;
  destination: string;
  dates: string;
  coverEmoji: string;
  status: "live" | "completed" | "planned";
  privacy: "public" | "friends" | "private";
  likes: number;
  comments: number;
  followers: string[];
  updates: TripUpdate[];
}

interface TripUpdate {
  id: string;
  text: string;
  image?: string;
  location?: string;
  timestamp: string;
  likes: number;
  comments: Comment[];
}

interface Comment {
  id: string;
  author: string;
  text: string;
  timestamp: string;
}

const SocialTripSharing = () => {
  const [trips, setTrips] = useState<SharedTrip[]>([
    {
      id: "1",
      title: "Tokyo Adventure 2026",
      destination: "Tokyo, Japan",
      dates: "Mar 15 - Mar 25",
      coverEmoji: "🗼",
      status: "live",
      privacy: "friends",
      likes: 24,
      comments: 8,
      followers: ["Alice", "Bob", "Charlie", "Diana"],
      updates: [
        {
          id: "u1", text: "Just arrived in Shibuya! The energy here is unreal 🎌",
          location: "Shibuya Crossing", timestamp: "2h ago", likes: 12,
          comments: [
            { id: "c1", author: "Alice", text: "So jealous! Try the ramen spot nearby!", timestamp: "1h ago" },
            { id: "c2", author: "Bob", text: "Have an amazing time! 🎉", timestamp: "45m ago" },
          ],
        },
        {
          id: "u2", text: "Morning at Meiji Shrine — peaceful start to the day 🌸",
          location: "Meiji Shrine", timestamp: "6h ago", likes: 18,
          comments: [],
        },
      ],
    },
    {
      id: "2",
      title: "Bali Retreat",
      destination: "Bali, Indonesia",
      dates: "Apr 10 - Apr 20",
      coverEmoji: "🏝️",
      status: "planned",
      privacy: "public",
      likes: 5,
      comments: 2,
      followers: ["Eve", "Frank"],
      updates: [],
    },
  ]);

  const [selectedTrip, setSelectedTrip] = useState<string | null>("1");
  const [newUpdate, setNewUpdate] = useState("");
  const [newComment, setNewComment] = useState<Record<string, string>>({});

  const currentTrip = trips.find((t) => t.id === selectedTrip);

  const postUpdate = () => {
    if (!newUpdate.trim() || !selectedTrip) return;
    setTrips(trips.map((t) => {
      if (t.id !== selectedTrip) return t;
      return {
        ...t,
        updates: [
          { id: Date.now().toString(), text: newUpdate, timestamp: "Just now", likes: 0, comments: [] },
          ...t.updates,
        ],
      };
    }));
    setNewUpdate("");
    toast.success("Update posted!");
  };

  const postComment = (updateId: string) => {
    const text = newComment[updateId];
    if (!text?.trim() || !selectedTrip) return;
    setTrips(trips.map((t) => {
      if (t.id !== selectedTrip) return t;
      return {
        ...t,
        updates: t.updates.map((u) => {
          if (u.id !== updateId) return u;
          return {
            ...u,
            comments: [...u.comments, { id: Date.now().toString(), author: "You", text, timestamp: "Just now" }],
          };
        }),
      };
    }));
    setNewComment({ ...newComment, [updateId]: "" });
  };

  const copyShareLink = (tripId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/shared-trip/${tripId}`);
    toast.success("Share link copied!");
  };

  const statusColors: Record<string, string> = {
    live: "bg-green-500/10 text-green-600 border-green-500/20",
    planned: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    completed: "bg-muted text-muted-foreground",
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Share2 className="w-6 h-6 text-primary" />
          Social Trip Sharing
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Share live updates, photos & itineraries with friends</p>
      </motion.div>

      <Tabs defaultValue="feed" className="space-y-4">
        <TabsList>
          <TabsTrigger value="feed">Live Feed</TabsTrigger>
          <TabsTrigger value="trips">My Trips</TabsTrigger>
        </TabsList>

        {/* My Trips Tab */}
        <TabsContent value="trips" className="space-y-3">
          {trips.map((trip, i) => (
            <motion.div key={trip.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card
                className={`cursor-pointer transition-colors ${selectedTrip === trip.id ? "border-primary" : "hover:border-primary/30"}`}
                onClick={() => setSelectedTrip(trip.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center text-2xl shrink-0">
                      {trip.coverEmoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-sm text-foreground">{trip.title}</h4>
                        <Badge variant="outline" className={`text-[10px] ${statusColors[trip.status]}`}>
                          {trip.status === "live" && <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1 animate-pulse" />}
                          {trip.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{trip.destination}</span>
                        <span>{trip.dates}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Heart className="w-3 h-3" />{trip.likes}</span>
                        <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" />{trip.comments}</span>
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" />{trip.followers.length} following</span>
                        <Badge variant="outline" className="text-[10px]">
                          {trip.privacy === "public" ? <Globe className="w-3 h-3 mr-1" /> : trip.privacy === "friends" ? <Users className="w-3 h-3 mr-1" /> : <LockIcon className="w-3 h-3 mr-1" />}
                          {trip.privacy}
                        </Badge>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="shrink-0" onClick={(e) => { e.stopPropagation(); copyShareLink(trip.id); }}>
                      <Link2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </TabsContent>

        {/* Live Feed */}
        <TabsContent value="feed" className="space-y-4">
          {currentTrip ? (
            <>
              {/* Post Update */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">{currentTrip.coverEmoji}</span>
                    <span className="text-sm font-medium text-foreground">{currentTrip.title}</span>
                    <Badge variant="outline" className={`text-[10px] ml-auto ${statusColors[currentTrip.status]}`}>
                      {currentTrip.status}
                    </Badge>
                  </div>
                  <Textarea
                    value={newUpdate}
                    onChange={(e) => setNewUpdate(e.target.value)}
                    placeholder="Share what's happening on your trip..."
                    className="mb-3 resize-none"
                    rows={2}
                  />
                  <div className="flex justify-between items-center">
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" className="text-muted-foreground"><Image className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-muted-foreground"><MapPin className="w-4 h-4" /></Button>
                    </div>
                    <Button size="sm" onClick={postUpdate} disabled={!newUpdate.trim()}>
                      <Send className="w-3 h-3 mr-1" /> Post
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Followers */}
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {currentTrip.followers.slice(0, 4).map((f) => (
                    <Avatar key={f} className="w-7 h-7 border-2 border-background">
                      <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">{f[0]}</AvatarFallback>
                    </Avatar>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">{currentTrip.followers.length} people following this trip</span>
              </div>

              {/* Updates */}
              <AnimatePresence>
                {currentTrip.updates.map((update, i) => (
                  <motion.div key={update.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                    <Card>
                      <CardContent className="p-4">
                        <p className="text-sm text-foreground mb-2">{update.text}</p>
                        {update.location && (
                          <Badge variant="outline" className="text-[10px] mb-2">
                            <MapPin className="w-3 h-3 mr-1" />{update.location}
                          </Badge>
                        )}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{update.timestamp}</span>
                          <button className="flex items-center gap-1 hover:text-primary transition-colors">
                            <Heart className="w-3 h-3" />{update.likes}
                          </button>
                          <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" />{update.comments.length}</span>
                        </div>

                        {/* Comments */}
                        {update.comments.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border space-y-2">
                            {update.comments.map((c) => (
                              <div key={c.id} className="flex items-start gap-2">
                                <Avatar className="w-5 h-5">
                                  <AvatarFallback className="text-[8px] bg-muted text-muted-foreground">{c.author[0]}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <span className="text-xs font-medium text-foreground">{c.author}</span>
                                  <p className="text-xs text-muted-foreground">{c.text}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Add Comment */}
                        <div className="flex items-center gap-2 mt-3">
                          <Input
                            value={newComment[update.id] || ""}
                            onChange={(e) => setNewComment({ ...newComment, [update.id]: e.target.value })}
                            placeholder="Add a comment..."
                            className="h-8 text-xs"
                            onKeyDown={(e) => e.key === "Enter" && postComment(update.id)}
                          />
                          <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0"
                            onClick={() => postComment(update.id)}>
                            <Send className="w-3 h-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>

              {currentTrip.updates.length === 0 && (
                <Card className="bg-muted/30">
                  <CardContent className="p-8 text-center">
                    <Share2 className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No updates yet. Start sharing your adventure!</p>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card className="bg-muted/30">
              <CardContent className="p-8 text-center">
                <Globe className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Select a trip from the "My Trips" tab to view its feed</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SocialTripSharing;
