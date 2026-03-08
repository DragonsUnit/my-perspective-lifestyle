import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, MoreVertical, Download, Trash2, Edit, Eye, Loader2 } from "lucide-react";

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

              {/* Verified badge */}
              {item.is_verified && (
                <div className="absolute top-2 right-2">
                  <Badge className="bg-primary/90 text-primary-foreground text-[10px] flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Aero Verified
                  </Badge>
                </div>
              )}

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

      <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Preview
              {preview?.is_verified && (
                <Badge className="bg-primary text-primary-foreground text-xs flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Aero Verified Authentic
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          {preview?.media_url && (
            <img src={preview.media_url} alt={preview.prompt} className="w-full rounded-lg" />
          )}
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{preview?.prompt}</p>
            <div className="flex gap-1 flex-wrap">
              {preview?.mood_tags?.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs capitalize">{tag}</Badge>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
