import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { Sparkles, Loader2, Image as ImageIcon, LayoutTemplate } from "lucide-react";

interface Props {
  businessId: string;
  serviceTitle?: string;
  onImageGenerated: (url: string) => void;
}

export default function AIImageGenerator({ businessId, serviceTitle, onImageGenerated }: Props) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"image" | "poster">("image");
  const [prompt, setPrompt] = useState("");
  const [headline, setHeadline] = useState(serviceTitle || "");
  const [subtitle, setSubtitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const buildPrompt = () => {
    if (mode === "poster") {
      return `Design a stunning promotional travel poster. Scene: ${prompt || serviceTitle || "premium travel experience"}. ` +
        `Render the poster title text "${headline}" as large bold typography integrated into the composition. ` +
        (subtitle ? `Add smaller elegant subtitle text "${subtitle}" beneath the title. ` : "") +
        `Style: vibrant, cinematic, high-end tourism marketing poster, magazine-quality, clean typographic layout with balanced negative space.`;
    }
    return prompt;
  };

  const handleGenerate = async () => {
    const finalPrompt = buildPrompt().trim();
    if (!finalPrompt) {
      toast({ title: "Add a description", variant: "destructive" });
      return;
    }
    setLoading(true);
    setPreview(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-media-studio", {
        body: { prompt: finalPrompt, businessId, action: "generate-image" },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const url = data?.media?.media_url;
      if (!url) throw new Error("No image returned");
      setPreview(url);
      toast({ title: mode === "poster" ? "Poster generated" : "Image generated" });
    } catch (e: any) {
      toast({ title: "Generation failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleUse = () => {
    if (preview) {
      onImageGenerated(preview);
      toast({ title: "Added to service images" });
      setOpen(false);
      setPreview(null);
      setPrompt("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          AI Generate
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Image & Poster Studio
          </DialogTitle>
          <DialogDescription>
            Generate professional visuals for your listing — photorealistic images or branded promotional posters.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={mode} onValueChange={(v) => setMode(v as any)}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="image" className="gap-2"><ImageIcon className="w-4 h-4" /> Photo</TabsTrigger>
            <TabsTrigger value="poster" className="gap-2"><LayoutTemplate className="w-4 h-4" /> Poster</TabsTrigger>
          </TabsList>

          <TabsContent value="image" className="space-y-3 pt-3">
            <Label>Describe the scene</Label>
            <Textarea
              placeholder={`e.g. "${serviceTitle || "Sunset infinity pool overlooking the ocean"}, golden hour, aspirational travel photography"`}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
          </TabsContent>

          <TabsContent value="poster" className="space-y-3 pt-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Poster headline</Label>
                <Input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Bali Escape" />
              </div>
              <div className="space-y-2">
                <Label>Subtitle (optional)</Label>
                <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="e.g. From $199 / night" />
              </div>
            </div>
            <Label>Scene description</Label>
            <Textarea
              placeholder='e.g. "Luxury beachfront villa at sunset, palm trees, calm ocean"'
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[80px]"
            />
          </TabsContent>
        </Tabs>

        {preview && (
          <div className="rounded-lg overflow-hidden border">
            <img src={preview} alt="Preview" className="w-full h-auto" />
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={handleGenerate} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {preview ? "Regenerate" : "Generate"}
          </Button>
          {preview && (
            <Button type="button" onClick={handleUse}>
              Use this image
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
