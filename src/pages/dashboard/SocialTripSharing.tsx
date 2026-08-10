import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Share2, MapPin, Heart, MessageCircle, Link2, Users, Globe,
  Lock as LockIcon, Send, Plus, Loader2, Sparkles, Radio, Trash2, UserPlus, UserCheck,
  ImagePlus, Film, X, Play,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";

type Privacy = "public" | "friends" | "private";
type Status = "planned" | "live" | "completed";

interface Trip {
  id: string;
  user_id: string;
  title: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  cover_emoji: string;
  status: Status;
  privacy: Privacy;
  mood: string | null;
  cover_media_url: string | null;
  cover_media_type: string | null;
}

interface Update {
  id: string;
  trip_id: string;
  user_id: string;
  text: string;
  location: string | null;
  mood: string | null;
  weather: string | null;
  image_url: string | null;
  media_type: string | null;
  media_urls: string[] | null;
  created_at: string;
}


interface Reaction { id: string; update_id: string; user_id: string; emoji: string }
interface Comment { id: string; update_id: string; user_id: string; author_name: string | null; text: string; created_at: string }
interface Follower { id: string; trip_id: string; user_id: string }

const STATUS_COLORS: Record<Status, string> = {
  live: "bg-green-500/10 text-green-600 border-green-500/20",
  planned: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  completed: "bg-muted text-muted-foreground",
};

const MOOD_TAGS = ["✨ Amazing", "😌 Chill", "🔥 Adventure", "🌊 Peaceful", "🍜 Foodie", "🎉 Party", "📸 Scenic"];
const EMOJIS = ["🌍", "✈️", "🗼", "🏝️", "🏔️", "🏛️", "🎒", "🚄", "🌸", "🌋", "🕌", "🏖️"];

export default function SocialTripSharing() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [followers, setFollowers] = useState<Follower[]>([]);
  const [loading, setLoading] = useState(true);

  // Composer state
  const [newUpdate, setNewUpdate] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newMood, setNewMood] = useState<string>("");
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [posting, setPosting] = useState(false);

  // Media attachments
  const [postMedia, setPostMedia] = useState<{ url: string; type: string }[]>([]);
  const [uploadingPost, setUploadingPost] = useState(false);
  const postFileRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const moveMedia = (from: number, to: number) => {
    setPostMedia((p) => {
      if (from === to || from < 0 || to < 0 || from >= p.length || to >= p.length) return p;
      const next = [...p];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  // Create trip dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Trip>>({
    title: "", destination: "", cover_emoji: "✈️", privacy: "friends", status: "planned",
  });
  const [coverMedia, setCoverMedia] = useState<{ url: string; type: string } | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverFileRef = useRef<HTMLInputElement>(null);

  const uploadToStorage = async (file: File): Promise<{ url: string; type: string } | null> => {
    if (!user) return null;
    const isVideo = file.type.startsWith("video/");
    const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(`${isVideo ? "Videos" : "Images"} must be under ${isVideo ? "50MB" : "10MB"}`);
      return null;
    }
    const ext = file.name.split(".").pop() || (isVideo ? "mp4" : "jpg");
    const path = `${user.id}/social/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("memory-media").upload(path, file, {
      cacheControl: "3600",
      contentType: file.type || undefined,
    });
    if (error) { toast.error(error.message); return null; }
    const { data } = supabase.storage.from("memory-media").getPublicUrl(path);
    return { url: data.publicUrl, type: isVideo ? "video" : "image" };
  };

  const handlePostFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadingPost(true);
    const picked = Array.from(files).slice(0, 4 - postMedia.length);
    const results = await Promise.all(picked.map(uploadToStorage));
    setPostMedia((p) => [...p, ...results.filter(Boolean) as { url: string; type: string }[]]);
    setUploadingPost(false);
    if (postFileRef.current) postFileRef.current.value = "";
  };

  const handleCoverFile = async (files: FileList | null) => {
    if (!files?.[0]) return;
    setUploadingCover(true);
    const res = await uploadToStorage(files[0]);
    if (res) setCoverMedia(res);
    setUploadingCover(false);
    if (coverFileRef.current) coverFileRef.current.value = "";
  };


  const currentTrip = useMemo(() => trips.find((t) => t.id === selectedTripId) || null, [trips, selectedTripId]);
  const isOwner = currentTrip && user?.id === currentTrip.user_id;

  // ---- Data fetching
  const loadTrips = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("shared_trips")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) { toast.error("Failed to load trips"); setLoading(false); return; }
    setTrips((data as Trip[]) || []);
    if (!selectedTripId && data && data.length) setSelectedTripId(data[0].id);
    setLoading(false);
  };

  const loadFeed = async (tripId: string) => {
    const [u, r, c, f] = await Promise.all([
      supabase.from("trip_updates").select("*").eq("trip_id", tripId).order("created_at", { ascending: false }),
      supabase.from("trip_reactions").select("*, trip_updates!inner(trip_id)").eq("trip_updates.trip_id", tripId),
      supabase.from("trip_comments").select("*, trip_updates!inner(trip_id)").eq("trip_updates.trip_id", tripId).order("created_at", { ascending: true }),
      supabase.from("trip_followers").select("*").eq("trip_id", tripId),
    ]);
    setUpdates((u.data as Update[]) || []);
    setReactions((r.data as any[]) || []);
    setComments((c.data as any[]) || []);
    setFollowers((f.data as Follower[]) || []);
  };

  useEffect(() => { if (user) loadTrips(); }, [user]);

  useEffect(() => {
    if (!selectedTripId) return;
    loadFeed(selectedTripId);
    const ch = supabase
      .channel(`trip-${selectedTripId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "trip_updates", filter: `trip_id=eq.${selectedTripId}` }, () => loadFeed(selectedTripId))
      .on("postgres_changes", { event: "*", schema: "public", table: "trip_reactions" }, () => loadFeed(selectedTripId))
      .on("postgres_changes", { event: "*", schema: "public", table: "trip_comments" }, () => loadFeed(selectedTripId))
      .on("postgres_changes", { event: "*", schema: "public", table: "trip_followers", filter: `trip_id=eq.${selectedTripId}` }, () => loadFeed(selectedTripId))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [selectedTripId]);

  // ---- Actions
  const createTrip = async () => {
    if (!user || !draft.title || !draft.destination) { toast.error("Add a title and destination"); return; }
    const { data, error } = await supabase
      .from("shared_trips")
      .insert({
        user_id: user.id,
        title: draft.title,
        destination: draft.destination,
        cover_emoji: draft.cover_emoji || "✈️",
        privacy: (draft.privacy as Privacy) || "friends",
        status: (draft.status as Status) || "planned",
        cover_media_url: coverMedia?.url || null,
        cover_media_type: coverMedia?.type || null,
      })
      .select()
      .single();
    if (error) { toast.error(error.message); return; }
    setTrips((prev) => [data as Trip, ...prev]);
    setSelectedTripId((data as Trip).id);
    setCreateOpen(false);
    setDraft({ title: "", destination: "", cover_emoji: "✈️", privacy: "friends", status: "planned" });
    setCoverMedia(null);
    toast.success("Trip created — start sharing!");
  };

  const deleteTrip = async (id: string) => {
    if (!confirm("Delete this trip and all its posts?")) return;
    const { error } = await supabase.from("shared_trips").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setTrips((p) => p.filter((t) => t.id !== id));
    if (selectedTripId === id) setSelectedTripId(null);
  };

  const setStatus = async (status: Status) => {
    if (!currentTrip) return;
    const { error } = await supabase.from("shared_trips").update({ status }).eq("id", currentTrip.id);
    if (error) return toast.error(error.message);
    setTrips((p) => p.map((t) => (t.id === currentTrip.id ? { ...t, status } : t)));
    toast.success(status === "live" ? "You're LIVE 🔴" : `Trip marked ${status}`);
  };

  const setPrivacy = async (privacy: Privacy) => {
    if (!currentTrip) return;
    const { error } = await supabase.from("shared_trips").update({ privacy }).eq("id", currentTrip.id);
    if (error) return toast.error(error.message);
    setTrips((p) => p.map((t) => (t.id === currentTrip.id ? { ...t, privacy } : t)));
  };

  const postUpdate = async () => {
    if (!user || !currentTrip || (!newUpdate.trim() && postMedia.length === 0)) return;
    setPosting(true);
    let weather: string | null = null;
    // fetch geolocation-based weather touch (unique feature) — best-effort, silent fail
    try {
      if (navigator.geolocation) {
        await new Promise<void>((res) => {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              try {
                const { data } = await supabase.functions.invoke("get-weather", {
                  body: { lat: pos.coords.latitude, lon: pos.coords.longitude },
                });
                if (data?.summary) weather = data.summary;
              } catch {}
              res();
            },
            () => res(),
            { timeout: 2500 }
          );
        });
      }
    } catch {}
    const { error } = await supabase.from("trip_updates").insert({
      trip_id: currentTrip.id,
      user_id: user.id,
      text: newUpdate,
      location: newLocation || null,
      mood: newMood || null,
      weather,
      image_url: postMedia.find((m) => m.type === "image")?.url || null,
      media_type: postMedia.length ? (postMedia.some((m) => m.type === "video") ? "video" : "image") : null,
      media_urls: postMedia.map((m) => m.url),
    });
    setPosting(false);
    if (error) return toast.error(error.message);
    setNewUpdate(""); setNewLocation(""); setNewMood(""); setPostMedia([]);
    toast.success("Posted to your live feed");

  };

  const deleteUpdate = async (id: string) => {
    const { error } = await supabase.from("trip_updates").delete().eq("id", id);
    if (error) return toast.error(error.message);
  };

  const toggleReaction = async (updateId: string, emoji = "❤️") => {
    if (!user) return;
    const mine = reactions.find((r) => r.update_id === updateId && r.user_id === user.id && r.emoji === emoji);
    if (mine) {
      await supabase.from("trip_reactions").delete().eq("id", mine.id);
    } else {
      await supabase.from("trip_reactions").insert({ update_id: updateId, user_id: user.id, emoji });
    }
  };

  const postComment = async (updateId: string) => {
    const text = newComment[updateId]?.trim();
    if (!user || !text) return;
    const author = user.user_metadata?.full_name || user.email?.split("@")[0] || "Traveler";
    const { error } = await supabase.from("trip_comments").insert({
      update_id: updateId, user_id: user.id, text, author_name: author,
    });
    if (error) return toast.error(error.message);
    setNewComment((p) => ({ ...p, [updateId]: "" }));
  };

  const toggleFollow = async () => {
    if (!user || !currentTrip) return;
    const mine = followers.find((f) => f.user_id === user.id);
    if (mine) {
      await supabase.from("trip_followers").delete().eq("id", mine.id);
      toast.success("Unfollowed");
    } else {
      await supabase.from("trip_followers").insert({ trip_id: currentTrip.id, user_id: user.id });
      toast.success("Following — you'll see live updates");
    }
  };

  const copyShareLink = (tripId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/dashboard/social?trip=${tripId}`);
    toast.success("Share link copied!");
  };

  // Read ?trip= param on mount
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("trip");
    if (p) setSelectedTripId(p);
  }, []);

  const reactionCount = (uid: string) => reactions.filter((r) => r.update_id === uid).length;
  const myReacted = (uid: string) => !!reactions.find((r) => r.update_id === uid && r.user_id === user?.id);
  const updateComments = (uid: string) => comments.filter((c) => c.update_id === uid);
  const iFollow = !!followers.find((f) => f.user_id === user?.id);

  if (!user) {
    return (
      <Card className="max-w-md mx-auto mt-10">
        <CardContent className="p-8 text-center space-y-3">
          <Globe className="w-10 h-10 text-primary mx-auto" />
          <h2 className="font-semibold text-lg">Sign in to share trips</h2>
          <p className="text-sm text-muted-foreground">Post live updates, react and follow other travelers.</p>
          <Link to="/auth"><Button>Sign in</Button></Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Share2 className="w-6 h-6 text-primary" />
            Social Trip Sharing
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Post real-time updates, mood tags & moments — followers see them instantly.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="shrink-0">
          <Plus className="w-4 h-4 mr-1" /> New Trip
        </Button>
      </motion.div>

      <Tabs defaultValue="feed" className="space-y-4">
        <TabsList>
          <TabsTrigger value="feed">Live Feed</TabsTrigger>
          <TabsTrigger value="trips">My Trips</TabsTrigger>
        </TabsList>

        {/* Trips */}
        <TabsContent value="trips" className="space-y-3">
          {loading && <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>}
          {!loading && trips.length === 0 && (
            <Card className="bg-muted/30">
              <CardContent className="p-8 text-center space-y-3">
                <Sparkles className="w-8 h-8 text-primary mx-auto" />
                <p className="text-sm text-muted-foreground">No trips yet. Create your first shareable trip.</p>
                <Button onClick={() => setCreateOpen(true)}><Plus className="w-4 h-4 mr-1" /> Create trip</Button>
              </CardContent>
            </Card>
          )}
          {trips.map((trip, i) => (
            <motion.div key={trip.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card
                className={`cursor-pointer transition-colors ${selectedTripId === trip.id ? "border-primary" : "hover:border-primary/30"}`}
                onClick={() => setSelectedTripId(trip.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {trip.cover_media_url ? (
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 relative bg-muted">
                        {trip.cover_media_type === "video" ? (
                          <>
                            <video src={trip.cover_media_url} className="w-full h-full object-cover" muted playsInline />
                            <Play className="w-4 h-4 text-white absolute inset-0 m-auto drop-shadow" />
                          </>
                        ) : (
                          <img src={trip.cover_media_url} alt={`${trip.title} cover`} className="w-full h-full object-cover" />
                        )}
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-2xl shrink-0">
                        {trip.cover_emoji}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h4 className="font-semibold text-sm text-foreground">{trip.title}</h4>
                        <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[trip.status]}`}>
                          {trip.status === "live" && <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1 animate-pulse" />}
                          {trip.status}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {trip.privacy === "public" ? <Globe className="w-3 h-3 mr-1" /> : trip.privacy === "friends" ? <Users className="w-3 h-3 mr-1" /> : <LockIcon className="w-3 h-3 mr-1" />}
                          {trip.privacy}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{trip.destination}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); copyShareLink(trip.id); }}>
                        <Link2 className="w-4 h-4" />
                      </Button>
                      {trip.user_id === user.id && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); deleteTrip(trip.id); }}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </TabsContent>

        {/* Feed */}
        <TabsContent value="feed" className="space-y-4">
          {currentTrip ? (
            <>
              {/* Trip header controls */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <span className="text-lg">{currentTrip.cover_emoji}</span>
                    <span className="text-sm font-medium text-foreground">{currentTrip.title}</span>
                    <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[currentTrip.status]}`}>
                      {currentTrip.status === "live" && <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1 animate-pulse" />}
                      {currentTrip.status}
                    </Badge>
                    <div className="ml-auto flex items-center gap-2">
                      {isOwner ? (
                        <>
                          <Select value={currentTrip.status} onValueChange={(v) => setStatus(v as Status)}>
                            <SelectTrigger className="h-8 w-[110px] text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="planned">Planned</SelectItem>
                              <SelectItem value="live"><Radio className="w-3 h-3 inline mr-1" />Live</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                            </SelectContent>
                          </Select>
                          <Select value={currentTrip.privacy} onValueChange={(v) => setPrivacy(v as Privacy)}>
                            <SelectTrigger className="h-8 w-[110px] text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="public">Public</SelectItem>
                              <SelectItem value="friends">Friends</SelectItem>
                              <SelectItem value="private">Private</SelectItem>
                            </SelectContent>
                          </Select>
                        </>
                      ) : (
                        <Button size="sm" variant={iFollow ? "secondary" : "default"} onClick={toggleFollow}>
                          {iFollow ? <><UserCheck className="w-3 h-3 mr-1" />Following</> : <><UserPlus className="w-3 h-3 mr-1" />Follow</>}
                        </Button>
                      )}
                    </div>
                  </div>

                  {isOwner && (
                    <>
                      <Textarea
                        value={newUpdate}
                        onChange={(e) => setNewUpdate(e.target.value)}
                        placeholder="What's happening on your trip right now?"
                        className="mb-2 resize-none"
                        rows={2}
                      />
                      <div className="flex flex-wrap gap-2 mb-2">
                        {MOOD_TAGS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setNewMood(newMood === m ? "" : m)}
                            className={`text-[11px] px-2 py-1 rounded-full border transition-colors ${
                              newMood === m ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/40"
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>

                      {/* Attachment previews — drag to reorder */}
                      {(postMedia.length > 0 || uploadingPost) && (
                        <div className="mb-2">
                          {postMedia.length > 1 && (
                            <p className="text-[11px] text-muted-foreground mb-1">Drag to reorder — first item leads the post</p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            {postMedia.map((m, i) => (
                              <div
                                key={m.url}
                                draggable
                                onDragStart={() => setDragIndex(i)}
                                onDragEnter={() => setDragOverIndex(i)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  if (dragIndex !== null) moveMedia(dragIndex, i);
                                  setDragIndex(null);
                                  setDragOverIndex(null);
                                }}
                                onDragEnd={() => { setDragIndex(null); setDragOverIndex(null); }}
                                className={cn(
                                  "relative w-20 h-20 rounded-lg overflow-hidden border bg-muted cursor-grab active:cursor-grabbing transition-all",
                                  dragIndex === i ? "opacity-50 scale-95" : "opacity-100",
                                  dragOverIndex === i && dragIndex !== i ? "border-primary ring-2 ring-primary/40" : "border-border"
                                )}
                              >
                                {m.type === "video" ? (
                                  <video src={m.url} className="w-full h-full object-cover pointer-events-none" muted playsInline />
                                ) : (
                                  <img src={m.url} alt="Attachment preview" className="w-full h-full object-cover pointer-events-none" />
                                )}
                                {m.type === "video" && (
                                  <Play className="w-5 h-5 text-white absolute inset-0 m-auto drop-shadow" />
                                )}
                                <span className="absolute top-1 left-1 text-[10px] font-semibold bg-background/85 rounded px-1">
                                  {i + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setPostMedia((p) => p.filter((x) => x.url !== m.url))}
                                  className="absolute top-1 right-1 bg-background/80 rounded-full p-0.5"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                                {postMedia.length > 1 && (
                                  <div className="absolute bottom-0 inset-x-0 flex justify-between bg-background/70 opacity-0 hover:opacity-100 transition-opacity">
                                    <button
                                      type="button"
                                      aria-label="Move left"
                                      disabled={i === 0}
                                      onClick={() => moveMedia(i, i - 1)}
                                      className="px-1.5 text-xs disabled:opacity-30"
                                    >
                                      ‹
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="Move right"
                                      disabled={i === postMedia.length - 1}
                                      onClick={() => moveMedia(i, i + 1)}
                                      className="px-1.5 text-xs disabled:opacity-30"
                                    >
                                      ›
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                            {uploadingPost && (
                              <div className="w-20 h-20 rounded-lg border border-dashed border-border flex items-center justify-center">
                                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2 items-center">
                        <input
                          ref={postFileRef}
                          type="file"
                          accept="image/*,video/*"
                          multiple
                          className="hidden"
                          onChange={(e) => handlePostFiles(e.target.files)}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8"
                          onClick={() => postFileRef.current?.click()}
                          disabled={uploadingPost || postMedia.length >= 4}
                        >
                          <ImagePlus className="w-3 h-3 mr-1" /> Photo / Video
                        </Button>
                        <Input
                          value={newLocation}
                          onChange={(e) => setNewLocation(e.target.value)}
                          placeholder="Add location (optional)"
                          className="h-8 text-xs flex-1"
                        />
                        <Button size="sm" onClick={postUpdate} disabled={(!newUpdate.trim() && postMedia.length === 0) || posting || uploadingPost}>
                          {posting ? <Loader2 className="w-3 h-3 animate-spin" /> : <><Send className="w-3 h-3 mr-1" /> Post</>}
                        </Button>
                      </div>

                    </>
                  )}
                </CardContent>
              </Card>

              {/* Followers */}
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {followers.slice(0, 4).map((f) => (
                    <Avatar key={f.id} className="w-7 h-7 border-2 border-background">
                      <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">{f.user_id.slice(0, 1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">{followers.length} following this trip</span>
              </div>

              {/* Updates */}
              <AnimatePresence>
                {updates.map((update, i) => (
                  <motion.div
                    key={update.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm text-foreground whitespace-pre-wrap">{update.text}</p>
                          {update.user_id === user.id && (
                            <button onClick={() => deleteUpdate(update.id)} className="text-muted-foreground hover:text-destructive shrink-0">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {(() => {
                          const urls = (update.media_urls && update.media_urls.length
                            ? update.media_urls
                            : update.image_url ? [update.image_url] : []);
                          if (!urls.length) return null;
                          return (
                            <div className={`mt-3 grid gap-2 ${urls.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                              {urls.map((url) => {
                                const isVideo = /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(url) || update.media_type === "video";
                                return isVideo ? (
                                  <video
                                    key={url}
                                    src={url}
                                    controls
                                    playsInline
                                    className="w-full rounded-xl border border-border max-h-80 object-cover bg-black"
                                  />
                                ) : (
                                  <img
                                    key={url}
                                    src={url}
                                    alt={`Trip moment in ${currentTrip.destination}`}
                                    loading="lazy"
                                    className="w-full rounded-xl border border-border max-h-80 object-cover"
                                  />
                                );
                              })}
                            </div>
                          );
                        })()}

                        <div className="flex flex-wrap gap-1 mt-2">
                          {update.mood && <Badge variant="outline" className="text-[10px]">{update.mood}</Badge>}
                          {update.location && (
                            <Badge variant="outline" className="text-[10px]">
                              <MapPin className="w-3 h-3 mr-1" />{update.location}
                            </Badge>
                          )}
                          {update.weather && <Badge variant="outline" className="text-[10px]">🌤️ {update.weather}</Badge>}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3">
                          <span>{new Date(update.created_at).toLocaleString()}</span>
                          <button
                            onClick={() => toggleReaction(update.id)}
                            className={`flex items-center gap-1 transition-colors ${myReacted(update.id) ? "text-red-500" : "hover:text-primary"}`}
                          >
                            <Heart className={`w-3 h-3 ${myReacted(update.id) ? "fill-current" : ""}`} />
                            {reactionCount(update.id)}
                          </button>
                          <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" />{updateComments(update.id).length}</span>
                        </div>

                        {updateComments(update.id).length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border space-y-2">
                            {updateComments(update.id).map((c) => (
                              <div key={c.id} className="flex items-start gap-2">
                                <Avatar className="w-5 h-5">
                                  <AvatarFallback className="text-[8px] bg-muted text-muted-foreground">
                                    {(c.author_name || "?")[0].toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <span className="text-xs font-medium text-foreground">{c.author_name || "Traveler"}</span>
                                  <p className="text-xs text-muted-foreground break-words">{c.text}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2 mt-3">
                          <Input
                            value={newComment[update.id] || ""}
                            onChange={(e) => setNewComment({ ...newComment, [update.id]: e.target.value })}
                            placeholder="Add a comment..."
                            className="h-8 text-xs"
                            onKeyDown={(e) => e.key === "Enter" && postComment(update.id)}
                          />
                          <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={() => postComment(update.id)}>
                            <Send className="w-3 h-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>

              {updates.length === 0 && (
                <Card className="bg-muted/30">
                  <CardContent className="p-8 text-center">
                    <Share2 className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {isOwner ? "No updates yet — post your first one above." : "The traveler hasn't posted yet."}
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card className="bg-muted/30">
              <CardContent className="p-8 text-center">
                <Globe className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Select a trip from "My Trips" or create one to start.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New shareable trip</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Trip title" value={draft.title || ""} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <Input placeholder="Destination" value={draft.destination || ""} onChange={(e) => setDraft({ ...draft, destination: e.target.value })} />

            {/* Cover photo / video */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Cover photo or video (optional)</p>
              <input
                ref={coverFileRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => handleCoverFile(e.target.files)}
              />
              {coverMedia ? (
                <div className="relative rounded-xl overflow-hidden border border-border">
                  {coverMedia.type === "video" ? (
                    <video src={coverMedia.url} className="w-full h-40 object-cover" controls muted playsInline />
                  ) : (
                    <img src={coverMedia.url} alt="Trip cover" className="w-full h-40 object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => setCoverMedia(null)}
                    className="absolute top-2 right-2 bg-background/85 rounded-full p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => coverFileRef.current?.click()}
                  disabled={uploadingCover}
                  className="w-full h-24 rounded-xl border border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-1 text-muted-foreground"
                >
                  {uploadingCover ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <ImagePlus className="w-4 h-4" />
                        <Film className="w-4 h-4" />
                      </div>
                      <span className="text-xs">Upload photo or video</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div>
              <p className="text-xs text-muted-foreground mb-2">Cover emoji</p>
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setDraft({ ...draft, cover_emoji: e })}
                    className={`w-10 h-10 text-lg rounded-lg border transition-colors ${
                      draft.cover_emoji === e ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select value={draft.status as string} onValueChange={(v) => setDraft({ ...draft, status: v as Status })}>
                <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="live">Live</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={draft.privacy as string} onValueChange={(v) => setDraft({ ...draft, privacy: v as Privacy })}>
                <SelectTrigger><SelectValue placeholder="Privacy" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="friends">Friends</SelectItem>
                  <SelectItem value="private">Private</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={createTrip}>Create trip</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
