import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Type, Music, ShieldCheck, Save, X } from "lucide-react";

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

interface MediaEditorProps {
  item: MediaItem | null;
  onClose: () => void;
  onSave: (id: string, updates: Partial<MediaItem>) => void;
}

export default function MediaEditor({ item, onClose, onSave }: MediaEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [textOverlay, setTextOverlay] = useState(item?.text_overlay || "");
  const [fontSize, setFontSize] = useState([32]);
  const [textPosition, setTextPosition] = useState<"top" | "center" | "bottom">("bottom");
  const [title, setTitle] = useState(item?.title || "");
  const [showVerifiedBadge, setShowVerifiedBadge] = useState(item?.is_verified || false);

  useEffect(() => {
    if (!item?.media_url || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      // Text overlay
      if (textOverlay) {
        ctx.save();
        const fs = fontSize[0] * (img.width / 600);
        ctx.font = `bold ${fs}px sans-serif`;
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.textAlign = "center";
        let y = img.height - fs;
        if (textPosition === "top") y = fs * 1.5;
        if (textPosition === "center") y = img.height / 2;
        // Background bar
        const metrics = ctx.measureText(textOverlay);
        const barHeight = fs * 1.6;
        ctx.fillRect(0, y - fs, img.width, barHeight);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(textOverlay, img.width / 2, y);
        ctx.restore();
      }

      // Verified badge
      if (showVerifiedBadge) {
        ctx.save();
        const bw = img.width * 0.3;
        const bh = img.width * 0.05;
        const bx = img.width - bw - 10;
        const by = 10;
        ctx.fillStyle = "rgba(59,130,246,0.9)";
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 6);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${bh * 0.5}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("✓ Aero Verified Authentic", bx + bw / 2, by + bh * 0.65);
        ctx.restore();
      }
    };
    img.src = item.media_url;
  }, [item?.media_url, textOverlay, fontSize, textPosition, showVerifiedBadge]);

  if (!item) return null;

  const handleSave = () => {
    onSave(item.id, {
      title,
      text_overlay: textOverlay,
      is_verified: showVerifiedBadge,
    });
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `aero-media-${item.id.slice(0, 8)}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Type className="h-5 w-5" /> Media Editor
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Canvas preview */}
          <div className="lg:col-span-2">
            <canvas
              ref={canvasRef}
              className="w-full rounded-lg border border-border"
            />
          </div>

          {/* Controls */}
          <div className="space-y-5">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name this media" />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Type className="h-4 w-4" /> Text Overlay
              </Label>
              <Input
                value={textOverlay}
                onChange={(e) => setTextOverlay(e.target.value)}
                placeholder="Add caption text..."
              />
            </div>

            <div className="space-y-2">
              <Label>Font Size: {fontSize[0]}px</Label>
              <Slider value={fontSize} onValueChange={setFontSize} min={16} max={72} step={2} />
            </div>

            <div className="space-y-2">
              <Label>Text Position</Label>
              <Select value={textPosition} onValueChange={(v: "top" | "center" | "bottom") => setTextPosition(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="top">Top</SelectItem>
                  <SelectItem value="center">Center</SelectItem>
                  <SelectItem value="bottom">Bottom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant={showVerifiedBadge ? "default" : "outline"}
                size="sm"
                onClick={() => setShowVerifiedBadge(!showVerifiedBadge)}
                className="flex items-center gap-1"
              >
                <ShieldCheck className="h-4 w-4" />
                Aero Verified Badge
              </Button>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Music className="h-4 w-4" /> Background Music
              </Label>
              <Select defaultValue="none">
                <SelectTrigger><SelectValue placeholder="Select music" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Music</SelectItem>
                  <SelectItem value="calm">Calm Ambient</SelectItem>
                  <SelectItem value="upbeat">Upbeat Travel</SelectItem>
                  <SelectItem value="romantic">Romantic</SelectItem>
                  <SelectItem value="adventure">Adventure</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">Music applies to video exports only</p>
            </div>

            <div className="flex gap-1 flex-wrap">
              {item.mood_tags?.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs capitalize">{tag}</Badge>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleDownload}>Download Edited</Button>
          <Button variant="ghost" onClick={onClose}><X className="h-4 w-4 mr-1" /> Cancel</Button>
          <Button onClick={handleSave}><Save className="h-4 w-4 mr-1" /> Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
