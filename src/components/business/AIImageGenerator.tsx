import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { Sparkles, Loader2, Image as ImageIcon, LayoutTemplate, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  businessId: string;
  serviceTitle?: string;
  onImageGenerated: (url: string) => void;
}

const VARIATION_COUNT = 4;

const STYLE_VARIANTS = [
  "cinematic golden hour lighting, aspirational tourism photography, ultra-detailed",
  "bright airy daylight, editorial magazine composition, crisp and clean",
  "moody dramatic lighting, rich saturated colors, premium lifestyle framing",
  "wide-angle vibrant scene, natural candid feel, travel documentary style",
  "soft pastel tones, dreamy atmospheric haze, boutique luxury vibe",
];

export default function AIImageGenerator({ businessId, serviceTitle, onImageGenerated }: Props) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"image" | "poster">("image");
  const [prompt, setPrompt] = useState("");
  const [headline, setHeadline] = useState(serviceTitle || "");
  const [subtitle, setSubtitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [variations, setVariations] = useState<(string | null)[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const buildPrompt = (styleHint: string) => {
    if (mode === "poster") {
      return `Design a stunning promotional travel poster. Scene: ${prompt || serviceTitle || "premium travel experience"}. ` +
        `Render the poster title text "${headline}" as large bold typography integrated into the composition. ` +
        (subtitle ? `Add smaller elegant subtitle text "${subtitle}" beneath the title. ` : "") +
        `Style: ${styleHint}, magazine-quality poster, clean typographic layout with balanced negative space.`;
    }
    return `${prompt}. Style: ${styleHint}.`;
  };

  const generateOne = async (styleHint: string, idx: number) => {
    try {
      const { data, error } = await supabase.functions.invoke("ai-media-studio", {
        body: { prompt: buildPrompt(styleHint), businessId, action: "generate-image" },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const url = data?.media?.media_url;
      if (!url) throw new Error("No image returned");
      setVariations((prev) => {
        const next = [...prev];
        next[idx] = url;
        return next;
      });
    } catch (e: any) {
      setVariations((prev) => {
        const next = [...prev];
        next[idx] = null;
        return next;
      });
      console.error(`Variation ${idx} failed:`, e.message);
    }
  };

  const handleGenerate = async () => {
    const base = mode === "poster" ? (prompt || serviceTitle || "") : prompt;
    if (!base.trim()) {
      toast({ title: "Add a description", variant: "destructive" });
      return;
    }
    setLoading(true);
    setSelectedIdx(null);
    setVariations(Array(VARIATION_COUNT).fill(undefined) as any);

    const styles = STYLE_VARIANTS.slice(0, VARIATION_COUNT);
    const results = await Promise.allSettled(styles.map((s, i) => generateOne(s, i)));
    const successes = results.filter((r) => r.status === "fulfilled").length;
    setLoading(false);
    if (successes === 0) {
      toast({ title: "Generation failed", description: "No variations produced. Try again.", variant: "destructive" });
    } else {
      toast({ title: `${successes} variation${successes > 1 ? "s" : ""} ready`, description: "Pick your favorite below." });
    }
  };

  const handleUse = () => {
    if (selectedIdx === null) return;
    const url = variations[selectedIdx];
    if (!url) return;
    onImageGenerated(url);
    toast({ title: "Added to service images" });
    setOpen(false);
    setVariations([]);
    setSelectedIdx(null);
    setPrompt("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          AI Generate
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Image & Poster Studio
          </DialogTitle>
          <DialogDescription>
            One click generates {VARIATION_COUNT} unique variations — pick your favorite.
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
              placeholder={`e.g. "${serviceTitle || "Sunset infinity pool overlooking the ocean"}, aspirational travel photography"`}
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

        {variations.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            {variations.map((url, i) => (
              <button
                key={i}
                type="button"
                onClick={() => url && setSelectedIdx(i)}
                disabled={!url}
                className={cn(
                  "relative aspect-square rounded-lg overflow-hidden border-2 transition-all group",
                  selectedIdx === i ? "border-primary ring-2 ring-primary/40" : "border-border hover:border-primary/50",
                  !url && "cursor-not-allowed"
                )}
              >
                {url ? (
                  <>
                    <img src={url} alt={`Variation ${i + 1}`} className="w-full h-full object-cover" />
                    {selectedIdx === i && (
                      <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                        <div className="bg-primary text-primary-foreground rounded-full p-2">
                          <Check className="w-5 h-5" />
                        </div>
                      </div>
                    )}
                  </>
                ) : url === null ? (
                  <div className="w-full h-full flex items-center justify-center bg-muted text-xs text-muted-foreground p-2 text-center">
                    Failed
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={handleGenerate} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
            {variations.length > 0 ? "Regenerate variations" : `Generate ${VARIATION_COUNT} variations`}
          </Button>
          {variations.length > 0 && (
            <Button type="button" onClick={handleUse} disabled={selectedIdx === null}>
              Use selected image
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
