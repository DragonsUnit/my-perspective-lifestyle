import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Image, Film, TrendingUp, Zap } from "lucide-react";
import PromptCard from "@/components/media-studio/PromptCard";
import MediaGallery from "@/components/media-studio/MediaGallery";
import MediaEditor from "@/components/media-studio/MediaEditor";

interface ContextType {
  user: any;
  profile: any;
}

interface MediaItem {
  id: string;
  prompt: string;
  media_type: string;
  media_url: string | null;
  mood_tags: string[];
  is_verified: boolean;
  title: string | null;
  text_overlay: string | null;
  status: string;
  created_at: string;
  metadata?: {
    keyframes?: { time: number; url: string; description: string }[];
    script?: string;
    duration_seconds?: number;
    video_api?: string;
    [key: string]: any;
  };
}

const FREE_LIMIT = 10;

export default function MediaStudio() {
  const { profile } = useOutletContext<ContextType>();
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [usage, setUsage] = useState<{ imageCount: number; videoCount: number; tier: string } | null>(null);

  useEffect(() => {
    if (profile?.id) {
      fetchMedia();
      fetchUsage();
    }
  }, [profile?.id]);

  const fetchMedia = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("studio_media")
      .select("*")
      .eq("business_id", profile.id)
      .order("created_at", { ascending: false });
    if (!error && data) setMedia(data as MediaItem[]);
    setIsLoading(false);
  };

  const fetchUsage = async () => {
    const month = new Date().toISOString().slice(0, 7);
    const { data } = await supabase
      .from("studio_usage")
      .select("*")
      .eq("business_id", profile.id)
      .eq("month", month)
      .single();
    setUsage(data ? { imageCount: data.image_count, videoCount: data.video_count, tier: data.tier } : { imageCount: 0, videoCount: 0, tier: "free" });
  };

  const handleGenerate = async (prompt: string, type: "image" | "video", options?: { duration?: number }) => {
    if (usage && usage.tier === "free" && usage.imageCount >= FREE_LIMIT) {
      toast.error("Free tier limit reached. Upgrade to Premium for unlimited generations.");
      return;
    }

    setIsGenerating(true);
    try {
      const action = type === "video" ? "generate-video" : "generate-image";
      const body: any = { prompt, businessId: profile.id, action };
      if (type === "video" && options?.duration) {
        body.duration = options.duration;
      }

      const { data, error } = await supabase.functions.invoke("ai-media-studio", { body });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success(type === "video" ? "Video storyboard generated!" : "Image generated successfully!");
      fetchMedia();
      fetchUsage();
    } catch (err: any) {
      toast.error(err.message || "Generation failed");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("studio_media").delete().eq("id", id);
    if (!error) {
      setMedia((prev) => prev.filter((m) => m.id !== id));
      toast.success("Media deleted");
    }
  };

  const handleEditorSave = async (id: string, updates: Partial<MediaItem>) => {
    const { error } = await supabase.from("studio_media").update(updates).eq("id", id);
    if (!error) {
      setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
      setEditingItem(null);
      toast.success("Changes saved");
    }
  };

  const images = media.filter((m) => m.media_type === "image");
  const videos = media.filter((m) => m.media_type === "video");
  const usagePercent = usage ? (usage.imageCount / FREE_LIMIT) * 100 : 0;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold">Aero Media Studio</h1>
        <p className="text-muted-foreground">AI-powered promotional media for your tourism business</p>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Images Created", value: images.length, icon: Image, color: "text-blue-500" },
          { label: "Videos Created", value: videos.length, icon: Film, color: "text-purple-500" },
          { label: "Verified Media", value: media.filter((m) => m.is_verified).length, icon: TrendingUp, color: "text-green-500" },
          { label: "Monthly Usage", value: `${usage?.imageCount || 0}/${usage?.tier === "free" ? FREE_LIMIT : "∞"}`, icon: Zap, color: "text-amber-500" },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="border-border">
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="text-xl font-bold">{stat.value}</p>
                  </div>
                  <stat.icon className={`h-8 w-8 ${stat.color} opacity-60`} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Usage bar for free tier */}
      {usage?.tier === "free" && (
        <Card className="border-border">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Free Tier Usage</span>
              <Badge variant="outline">{usage.imageCount} / {FREE_LIMIT} generations</Badge>
            </div>
            <Progress value={Math.min(usagePercent, 100)} className="h-2" />
            {usagePercent >= 80 && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                Approaching limit — upgrade to Premium for unlimited AI generation
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Prompt card */}
      <PromptCard
        onGenerate={handleGenerate}
        isGenerating={isGenerating}
        usageInfo={usage ? { imageCount: usage.imageCount, limit: FREE_LIMIT, tier: usage.tier } : null}
      />

      {/* Gallery */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All ({media.length})</TabsTrigger>
          <TabsTrigger value="images">Images ({images.length})</TabsTrigger>
          <TabsTrigger value="videos">Videos ({videos.length})</TabsTrigger>
          <TabsTrigger value="verified">Verified ({media.filter((m) => m.is_verified).length})</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-4">
          <MediaGallery items={media} isLoading={isLoading} onDelete={handleDelete} onEdit={setEditingItem} />
        </TabsContent>
        <TabsContent value="images" className="mt-4">
          <MediaGallery items={images} isLoading={isLoading} onDelete={handleDelete} onEdit={setEditingItem} />
        </TabsContent>
        <TabsContent value="videos" className="mt-4">
          <MediaGallery items={videos} isLoading={isLoading} onDelete={handleDelete} onEdit={setEditingItem} />
        </TabsContent>
        <TabsContent value="verified" className="mt-4">
          <MediaGallery items={media.filter((m) => m.is_verified)} isLoading={isLoading} onDelete={handleDelete} onEdit={setEditingItem} />
        </TabsContent>
      </Tabs>

      {/* Editor modal */}
      <MediaEditor item={editingItem} onClose={() => setEditingItem(null)} onSave={handleEditorSave} />
    </div>
  );
}
