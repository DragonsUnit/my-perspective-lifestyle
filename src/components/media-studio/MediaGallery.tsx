import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, MoreVertical, Download, Trash2, Edit, Eye, Loader2, Film, Clock } from "lucide-react";

interface Keyframe {
  time: number;
  url: string;
  description: string;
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
    keyframes?: Keyframe[];
    script?: string;
    duration_seconds?: number;
    video_api?: string;
    [key: string]: any;
  };
}

interface MediaGalleryProps {
  items: MediaItem[];
  isLoading: boolean;
  onDelete: (id: string) => void;
  onEdit: (item: MediaItem) => void;
}

const moodColors: Record<string, string> = {
  calm: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  adventurous: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  romantic: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300",
  "family-friendly": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
};

export default function MediaGallery({ items, isLoading, onDelete, onEdit }: MediaGalleryProps) {
  const [preview, setPreview] = useState<MediaItem | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="aspect-[4/3] rounded-xl bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="border-dashed border-2 border-border">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Eye className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-lg mb-1">No media yet</h3>
          <p className="text-muted-foreground text-sm">Generate your first tourism visual using the prompt above</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <AnimatePresence>
          {items.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: i * 0.05 }}
              className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-border bg-muted cursor-pointer"
              onClick={() => setPreview(item)}
            >
              {item.status === "generating" ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : item.media_url ? (
                <img
                  src={item.media_url}
                  alt={item.prompt}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  loading="lazy"
                />
              ) : null}

              {/* Video badge */}
              {item.media_type === "video" && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-12 h-12 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center">
                    <Film className="h-6 w-6 text-primary" />
                  </div>
                </div>
              )}

              {/* Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

              {/* Mood tags */}
              <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
                {item.mood_tags?.map((tag) => (
                  <Badge key={tag} className={`text-[10px] ${moodColors[tag] || "bg-muted text-muted-foreground"}`}>
                    {tag}
                  </Badge>
                ))}
              </div>

              {/* Type + duration badge */}
              <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                {item.is_verified && (
                  <Badge className="bg-primary/90 text-primary-foreground text-[10px] flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Verified
                  </Badge>
                )}
                {item.media_type === "video" && item.metadata?.duration_seconds && (
                  <Badge variant="secondary" className="text-[10px] flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {item.metadata.duration_seconds}s
                  </Badge>
                )}
              </div>

              {/* Actions */}
              <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                    <Button size="icon" variant="secondary" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(item); }}>
                      <Edit className="h-4 w-4 mr-2" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => {
                      e.stopPropagation();
                      if (item.media_url) window.open(item.media_url, "_blank");
                    }}>
                      <Download className="h-4 w-4 mr-2" /> Download
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                    >
                      <Trash2 className="h-4 w-4 mr-2" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Prompt text on hover */}
              <div className="absolute bottom-2 left-2 right-10 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-white text-xs truncate">{item.prompt}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Preview dialog */}
      <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {preview?.media_type === "video" ? "Video Storyboard Preview" : "Image Preview"}
              {preview?.is_verified && (
                <Badge className="bg-primary text-primary-foreground text-xs flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Aero Verified Authentic
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          {/* Image preview */}
          {preview?.media_type === "image" && preview?.media_url && (
            <img src={preview.media_url} alt={preview.prompt} className="w-full rounded-lg" />
          )}

          {/* Video storyboard preview */}
          {preview?.media_type === "video" && preview?.metadata?.keyframes && (
            <div className="space-y-4">
              {/* Keyframe timeline */}
              <div className="grid grid-cols-3 gap-3">
                {(preview.metadata.keyframes as Keyframe[]).map((kf, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.15 }}
                    className="space-y-2"
                  >
                    <div className="relative aspect-video rounded-lg overflow-hidden border border-border">
                      <img src={kf.url} alt={kf.description} className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                        <div className="flex items-center justify-between">
                          <span className="text-white text-[10px] font-medium">{kf.description}</span>
                          <Badge variant="secondary" className="text-[10px]">
                            {kf.time}s
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Timeline bar */}
              <div className="relative h-8 rounded-full bg-muted overflow-hidden">
                <div className="absolute inset-0 flex items-center">
                  {(preview.metadata.keyframes as Keyframe[]).map((kf, idx) => {
                    const duration = preview.metadata?.duration_seconds || 30;
                    const left = (kf.time / duration) * 100;
                    return (
                      <div
                        key={idx}
                        className="absolute w-3 h-3 rounded-full bg-primary border-2 border-background shadow-md"
                        style={{ left: `${left}%`, transform: "translateX(-50%)" }}
                        title={`${kf.description} @ ${kf.time}s`}
                      />
                    );
                  })}
                  <div className="w-full h-1 bg-primary/30 rounded-full" />
                </div>
                <div className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">0s</div>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                  {preview.metadata.duration_seconds || 30}s
                </div>
              </div>

              {/* Script */}
              {preview.metadata.script && (
                <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Film className="h-4 w-4 text-primary" />
                    Director's Storyboard Script
                  </h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {preview.metadata.script}
                  </p>
                </div>
              )}

              {/* API connection notice */}
              {preview.metadata.video_api === "pending_connection" && (
                <div className="rounded-lg border border-dashed border-primary/50 bg-primary/5 p-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    🎬 This is a storyboard preview. Connect <strong>RunwayML</strong>, <strong>Luma AI</strong>, or <strong>Replicate</strong> to render full video.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{preview?.prompt}</p>
            <div className="flex gap-1 flex-wrap">
              {preview?.mood_tags?.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs capitalize">{tag}</Badge>
              ))}
              {preview?.media_type === "video" && preview?.metadata?.duration_seconds && (
                <Badge variant="outline" className="text-xs">{preview.metadata.duration_seconds}s video</Badge>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
