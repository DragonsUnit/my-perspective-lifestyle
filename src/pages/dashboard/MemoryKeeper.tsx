import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, Plus, Search, Star, StarOff, Image, Mic, MicOff, MapPin,
  Calendar, Sparkles, ChevronRight, X, Upload, Trash2, Heart,
  CloudRain, Sun, Sunset, Mountain, Building2, Palmtree, UtensilsCrossed,
  Compass, Users, Volume2, Camera, FileText, Clock, Filter
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface TripMemory {
  id: string;
  user_id: string;
  title: string;
  destination: string | null;
  start_date: string | null;
  end_date: string | null;
  cover_image_url: string | null;
  ai_summary: string | null;
  ai_highlights: any[];
  mood_snapshot: string | null;
  tags: string[];
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

interface MemoryEntry {
  id: string;
  memory_id: string;
  user_id: string;
  entry_type: string;
  content: string | null;
  media_url: string | null;
  location: string | null;
  mood: string | null;
  energy_level: number | null;
  ai_caption: string | null;
  metadata: any;
  entry_date: string;
  created_at: string;
}

const highlightIcons: Record<string, React.ElementType> = {
  sunrise: Sun, sunset: Sunset, food: UtensilsCrossed, adventure: Mountain,
  calm: CloudRain, discovery: Compass, connection: Users, nature: Palmtree,
  city: Building2, beach: Palmtree,
};

const moodEmojis: Record<string, string> = {
  happy: "😊", relaxed: "😌", adventurous: "🤩", calm: "🧘",
  excited: "🎉", nostalgic: "🥹", grateful: "🙏", tired: "😴",
};

export default function MemoryKeeper() {
  const [memories, setMemories] = useState<TripMemory[]>([]);
  const [selectedMemory, setSelectedMemory] = useState<TripMemory | null>(null);
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMood, setFilterMood] = useState<string>("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEntryDialog, setShowEntryDialog] = useState(false);
  const [generatingHighlights, setGeneratingHighlights] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  // New memory form
  const [newTitle, setNewTitle] = useState("");
  const [newDestination, setNewDestination] = useState("");
  const [newStartDate, setNewStartDate] = useState("");
  const [newEndDate, setNewEndDate] = useState("");
  const [newMood, setNewMood] = useState("");

  // New entry form
  const [entryContent, setEntryContent] = useState("");
  const [entryLocation, setEntryLocation] = useState("");
  const [entryMood, setEntryMood] = useState("");
  const [entryType, setEntryType] = useState<"text" | "photo" | "voice">("text");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const speechSupported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  // Fetch memories
  const fetchMemories = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("trip_memories")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (!error && data) setMemories(data as unknown as TripMemory[]);
    setLoading(false);
  }, [user]);

  // Fetch entries for a memory
  const fetchEntries = useCallback(async (memoryId: string) => {
    const { data, error } = await supabase
      .from("memory_entries")
      .select("*")
      .eq("memory_id", memoryId)
      .order("entry_date", { ascending: true });
    if (!error && data) setEntries(data as unknown as MemoryEntry[]);
  }, []);

  useEffect(() => { fetchMemories(); }, [fetchMemories]);

  useEffect(() => {
    if (selectedMemory) fetchEntries(selectedMemory.id);
  }, [selectedMemory, fetchEntries]);

  // Create new memory
  const handleCreateMemory = async () => {
    if (!user || !newTitle) return;
    const { data, error } = await supabase.from("trip_memories").insert({
      user_id: user.id,
      title: newTitle,
      destination: newDestination || null,
      start_date: newStartDate || null,
      end_date: newEndDate || null,
      mood_snapshot: newMood || null,
    }).select().single();

    if (error) { toast.error(error.message); return; }
    toast.success("Memory created!");
    setShowCreateDialog(false);
    setNewTitle(""); setNewDestination(""); setNewStartDate(""); setNewEndDate(""); setNewMood("");
    fetchMemories();
    if (data) setSelectedMemory(data as unknown as TripMemory);
  };

  // Add entry
  const handleAddEntry = async () => {
    if (!user || !selectedMemory || (!entryContent && entryType !== "photo")) return;
    let finalContent = entryContent;
    let finalType = entryType;

    // If voice, process through AI
    if (entryType === "voice" && voiceText) {
      try {
        const { data, error } = await supabase.functions.invoke("ai-memory-keeper", {
          body: {
            action: "voice_note_summary",
            memory: { transcription: voiceText, location: entryLocation, tripTitle: selectedMemory.title },
          },
        });
        if (!error && data?.result) {
          finalContent = `**${data.result.title}**\n\n${data.result.polishedContent}\n\n_Key moment: ${data.result.keyMoment}_`;
          setEntryMood(data.result.mood || entryMood);
        }
      } catch { /* use raw text */ }
    }

    const { error } = await supabase.from("memory_entries").insert({
      memory_id: selectedMemory.id,
      user_id: user.id,
      entry_type: finalType,
      content: finalContent || null,
      location: entryLocation || null,
      mood: entryMood || null,
    });

    if (error) { toast.error(error.message); return; }
    toast.success("Entry added!");
    setShowEntryDialog(false);
    setEntryContent(""); setEntryLocation(""); setEntryMood(""); setVoiceText("");
    fetchEntries(selectedMemory.id);
  };

  // Upload photo
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !selectedMemory) return;
    setUploadingPhoto(true);

    const path = `${user.id}/${selectedMemory.id}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage.from("memory-media").upload(path, file);
    if (uploadError) { toast.error("Upload failed"); setUploadingPhoto(false); return; }

    const { data: urlData } = supabase.storage.from("memory-media").getPublicUrl(path);

    // Get AI caption
    let aiCaption = null;
    try {
      const { data } = await supabase.functions.invoke("ai-memory-keeper", {
        body: {
          action: "caption_photo",
          memory: { destination: selectedMemory.destination, location: entryLocation, mood: entryMood },
        },
      });
      if (data?.result) aiCaption = data.result.caption;
    } catch { /* skip caption */ }

    await supabase.from("memory_entries").insert({
      memory_id: selectedMemory.id,
      user_id: user.id,
      entry_type: "photo",
      media_url: urlData.publicUrl,
      ai_caption: aiCaption,
      location: entryLocation || null,
      mood: entryMood || null,
    });

    // Set as cover if first photo
    if (!selectedMemory.cover_image_url) {
      await supabase.from("trip_memories").update({ cover_image_url: urlData.publicUrl }).eq("id", selectedMemory.id);
      setSelectedMemory({ ...selectedMemory, cover_image_url: urlData.publicUrl });
    }

    toast.success("Photo added!");
    setUploadingPhoto(false);
    fetchEntries(selectedMemory.id);
  };

  // Generate AI highlights
  const handleGenerateHighlights = async () => {
    if (!selectedMemory) return;
    setGeneratingHighlights(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-memory-keeper", {
        body: { action: "generate_highlights", entries, memory: selectedMemory },
      });
      if (error) throw error;
      if (data?.result) {
        await supabase.from("trip_memories").update({
          ai_summary: data.result.summary,
          ai_highlights: data.result.highlights || [],
        }).eq("id", selectedMemory.id);

        setSelectedMemory({
          ...selectedMemory,
          ai_summary: data.result.summary,
          ai_highlights: data.result.highlights || [],
        });
        toast.success("Highlights generated!");
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to generate highlights");
    } finally {
      setGeneratingHighlights(false);
    }
  };

  // Toggle favorite
  const toggleFavorite = async (memory: TripMemory) => {
    await supabase.from("trip_memories").update({ is_favorite: !memory.is_favorite }).eq("id", memory.id);
    setMemories(prev => prev.map(m => m.id === memory.id ? { ...m, is_favorite: !m.is_favorite } : m));
    if (selectedMemory?.id === memory.id) setSelectedMemory({ ...memory, is_favorite: !memory.is_favorite });
  };

  // Delete memory
  const deleteMemory = async (id: string) => {
    await supabase.from("trip_memories").delete().eq("id", id);
    setMemories(prev => prev.filter(m => m.id !== id));
    if (selectedMemory?.id === id) { setSelectedMemory(null); setEntries([]); }
    toast.success("Memory deleted");
  };

  // Voice recording
  const startRecording = () => {
    if (!speechSupported) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (e: any) => {
      const transcript = Array.from(e.results).map((r: any) => r[0].transcript).join("");
      setVoiceText(transcript);
      setEntryContent(transcript);
    };
    recognition.onend = () => setIsRecording(false);
    recognition.onerror = () => setIsRecording(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setIsRecording(false);
  };

  // Search/filter
  const filteredMemories = memories.filter(m => {
    const matchesSearch = !searchQuery ||
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.destination?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.tags?.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesMood = !filterMood || m.mood_snapshot === filterMood;
    return matchesSearch && matchesMood;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            Memory Keeper
          </h1>
          <p className="text-muted-foreground mt-1">Your personal travel journal — photos, voice notes, and AI-written highlights</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} className="rounded-xl gap-2">
          <Plus className="w-4 h-4" /> New Memory
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search memories... (e.g. 'calm beach moments')"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 rounded-xl"
          />
        </div>
        <Select value={filterMood} onValueChange={setFilterMood}>
          <SelectTrigger className="w-[160px] rounded-xl">
            <Filter className="w-4 h-4 mr-1" />
            <SelectValue placeholder="All moods" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All moods</SelectItem>
            {Object.entries(moodEmojis).map(([mood, emoji]) => (
              <SelectItem key={mood} value={mood}>{emoji} {mood}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Memory List */}
        <div className="lg:col-span-1 space-y-3">
          {loading ? (
            <div className="flex flex-col items-center py-12 space-y-3">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }} className="w-10 h-10 rounded-full border-3 border-primary/20 border-t-primary" />
              <p className="text-sm text-muted-foreground">Loading memories...</p>
            </div>
          ) : filteredMemories.length === 0 ? (
            <div className="text-center py-12 bg-muted/20 rounded-2xl border border-border">
              <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">No memories yet</p>
              <p className="text-sm text-muted-foreground mt-1">Start capturing your travel moments</p>
              <Button onClick={() => setShowCreateDialog(true)} variant="outline" className="mt-4 rounded-xl">
                <Plus className="w-4 h-4 mr-1" /> Create your first memory
              </Button>
            </div>
          ) : (
            <AnimatePresence>
              {filteredMemories.map((memory, i) => (
                <motion.button
                  key={memory.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedMemory(memory)}
                  className={cn(
                    "w-full text-left rounded-2xl border overflow-hidden transition-all hover:shadow-md",
                    selectedMemory?.id === memory.id ? "border-primary shadow-lg ring-2 ring-primary/20" : "border-border"
                  )}
                >
                  {memory.cover_image_url && (
                    <div className="h-24 bg-muted overflow-hidden">
                      <img src={memory.cover_image_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm truncate flex-1">{memory.title}</h3>
                      <button onClick={(e) => { e.stopPropagation(); toggleFavorite(memory); }} className="shrink-0 ml-2">
                        {memory.is_favorite ? <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" /> : <StarOff className="w-4 h-4 text-muted-foreground" />}
                      </button>
                    </div>
                    {memory.destination && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" /> {memory.destination}</p>
                    )}
                    {memory.start_date && (
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3" /> {format(new Date(memory.start_date), "MMM d, yyyy")}</p>
                    )}
                    {memory.mood_snapshot && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {moodEmojis[memory.mood_snapshot] || "🌟"} {memory.mood_snapshot}
                      </span>
                    )}
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Memory Detail */}
        <div className="lg:col-span-2">
          {selectedMemory ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
              {/* Header */}
              <div className="bg-card rounded-2xl border border-border overflow-hidden">
                {selectedMemory.cover_image_url && (
                  <div className="h-48 bg-muted overflow-hidden relative">
                    <img src={selectedMemory.cover_image_url} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                    <div className="absolute bottom-4 left-4">
                      <h2 className="text-xl font-display font-bold text-foreground">{selectedMemory.title}</h2>
                      {selectedMemory.destination && <p className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" /> {selectedMemory.destination}</p>}
                    </div>
                  </div>
                )}
                {!selectedMemory.cover_image_url && (
                  <div className="p-5">
                    <h2 className="text-xl font-display font-bold">{selectedMemory.title}</h2>
                    {selectedMemory.destination && <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1"><MapPin className="w-3 h-3" /> {selectedMemory.destination}</p>}
                  </div>
                )}

                <div className="p-4 flex gap-2 flex-wrap border-t border-border/50">
                  <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1" onClick={() => { setEntryType("text"); setShowEntryDialog(true); }}>
                    <FileText className="w-3 h-3" /> Add Note
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1" onClick={() => fileInputRef.current?.click()}>
                    <Camera className="w-3 h-3" /> {uploadingPhoto ? "Uploading..." : "Add Photo"}
                  </Button>
                  {speechSupported && (
                    <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1" onClick={() => { setEntryType("voice"); setShowEntryDialog(true); }}>
                      <Mic className="w-3 h-3" /> Voice Note
                    </Button>
                  )}
                  <Button
                    size="sm"
                    className="rounded-xl text-xs gap-1 ml-auto"
                    onClick={handleGenerateHighlights}
                    disabled={generatingHighlights || entries.length === 0}
                  >
                    <Sparkles className="w-3 h-3" />
                    {generatingHighlights ? "Generating..." : "AI Highlights"}
                  </Button>
                  <Button size="sm" variant="ghost" className="rounded-xl text-xs text-destructive" onClick={() => deleteMemory(selectedMemory.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </div>

              {/* AI Summary */}
              {selectedMemory.ai_summary && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 rounded-2xl p-5 border border-primary/10">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <h3 className="font-semibold text-sm">AI-Generated Summary</h3>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-line">{selectedMemory.ai_summary}</p>
                </motion.div>
              )}

              {/* AI Highlights */}
              {selectedMemory.ai_highlights && selectedMemory.ai_highlights.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Highlights</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedMemory.ai_highlights.map((h: any, i: number) => {
                      const HIcon = highlightIcons[h.icon] || Sparkles;
                      return (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.08 }}
                          className="bg-card rounded-xl p-3 border border-border/50 hover:border-primary/20 transition-colors"
                        >
                          <div className="flex items-start gap-2">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                              <HIcon className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold">{h.title}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{h.description}</p>
                              {h.mood && <span className="text-[10px] text-primary/70 italic">{h.mood}</span>}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Entries Timeline */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Timeline ({entries.length} entries)
                </h3>
                {entries.length === 0 ? (
                  <div className="text-center py-8 bg-muted/20 rounded-2xl border border-border">
                    <p className="text-sm text-muted-foreground">No entries yet. Add photos, notes, or voice memos!</p>
                  </div>
                ) : (
                  <div className="space-y-3 relative before:absolute before:left-5 before:top-0 before:bottom-0 before:w-px before:bg-border">
                    {entries.map((entry, i) => (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="relative pl-12"
                      >
                        <div className="absolute left-3 top-3 w-5 h-5 rounded-full bg-card border-2 border-primary flex items-center justify-center z-10">
                          {entry.entry_type === "photo" ? <Image className="w-2.5 h-2.5 text-primary" /> :
                           entry.entry_type === "voice" ? <Volume2 className="w-2.5 h-2.5 text-primary" /> :
                           <FileText className="w-2.5 h-2.5 text-primary" />}
                        </div>
                        <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
                          {entry.media_url && (
                            <img src={entry.media_url} alt="" className="w-full h-40 object-cover" />
                          )}
                          <div className="p-3 space-y-1">
                            {entry.ai_caption && (
                              <p className="text-sm italic text-primary/80">"{entry.ai_caption}"</p>
                            )}
                            {entry.content && (
                              <p className="text-sm whitespace-pre-line">{entry.content}</p>
                            )}
                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground pt-1">
                              {entry.location && <span className="flex items-center gap-0.5"><MapPin className="w-2.5 h-2.5" />{entry.location}</span>}
                              {entry.mood && <span>{moodEmojis[entry.mood] || "🌟"} {entry.mood}</span>}
                              <span className="ml-auto">{format(new Date(entry.entry_date), "MMM d, h:mm a")}</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 bg-muted/10 rounded-2xl border border-dashed border-border">
              <BookOpen className="w-12 h-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground font-medium">Select a memory to view</p>
              <p className="text-sm text-muted-foreground/70 mt-1">Or create a new one to get started</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Memory Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Plus className="w-5 h-5 text-primary" /> New Memory</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Title *</label>
              <Input placeholder="e.g. Goa Beach Escape 2026" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="rounded-xl" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Destination</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="e.g. Goa, India" value={newDestination} onChange={(e) => setNewDestination(e.target.value)} className="pl-9 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1 block">Start Date</label>
                <Input type="date" value={newStartDate} onChange={(e) => setNewStartDate(e.target.value)} className="rounded-xl" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">End Date</label>
                <Input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)} className="rounded-xl" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Overall Mood</label>
              <div className="flex gap-2 flex-wrap">
                {Object.entries(moodEmojis).map(([mood, emoji]) => (
                  <button
                    key={mood}
                    onClick={() => setNewMood(mood)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                      newMood === mood ? "bg-primary text-primary-foreground border-primary" : "bg-muted/30 border-border hover:border-primary/30"
                    )}
                  >
                    {emoji} {mood}
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={handleCreateMemory} className="w-full rounded-xl" disabled={!newTitle}>
              Create Memory
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Entry Dialog */}
      <Dialog open={showEntryDialog} onOpenChange={setShowEntryDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {entryType === "voice" ? <Mic className="w-5 h-5 text-primary" /> : <FileText className="w-5 h-5 text-primary" />}
              {entryType === "voice" ? "Voice Note" : "Add Note"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {entryType === "voice" && speechSupported && (
              <div className="text-center space-y-3">
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={cn(
                    "w-16 h-16 rounded-full flex items-center justify-center mx-auto transition-all",
                    isRecording ? "bg-destructive text-destructive-foreground animate-pulse shadow-lg shadow-destructive/30" : "bg-primary text-primary-foreground hover:scale-105"
                  )}
                >
                  {isRecording ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </button>
                <p className="text-xs text-muted-foreground">{isRecording ? "Recording... tap to stop" : "Tap to start recording"}</p>
                {voiceText && <p className="text-sm bg-muted/30 rounded-xl p-3 text-left">{voiceText}</p>}
              </div>
            )}
            <div>
              <label className="text-sm font-medium mb-1 block">{entryType === "voice" ? "Or type your note" : "Your note"}</label>
              <Textarea
                placeholder="What happened? How did it feel?"
                value={entryContent}
                onChange={(e) => setEntryContent(e.target.value)}
                className="rounded-xl min-h-[100px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1 block">Location</label>
                <Input placeholder="Where?" value={entryLocation} onChange={(e) => setEntryLocation(e.target.value)} className="rounded-xl" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Mood</label>
                <Select value={entryMood} onValueChange={setEntryMood}>
                  <SelectTrigger className="rounded-xl"><SelectValue placeholder="Mood" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(moodEmojis).map(([mood, emoji]) => (
                      <SelectItem key={mood} value={mood}>{emoji} {mood}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleAddEntry} className="w-full rounded-xl" disabled={!entryContent && !voiceText}>
              Save Entry
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
