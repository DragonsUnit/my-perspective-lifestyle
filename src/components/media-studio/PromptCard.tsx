import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Mic, MicOff, Sparkles, Image, Film, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface PromptCardProps {
  onGenerate: (prompt: string, type: "image" | "video", options?: { duration?: number }) => void;
  isGenerating: boolean;
  usageInfo: { imageCount: number; limit: number; tier: string } | null;
}

export default function PromptCard({ onGenerate, isGenerating, usageInfo }: PromptCardProps) {
  const [prompt, setPrompt] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [videoDuration, setVideoDuration] = useState("30");
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const detectedMoods = (() => {
    const lower = prompt.toLowerCase();
    const moods: string[] = [];
    if (/calm|serene|peaceful|relaxed|sunset|tranquil/.test(lower)) moods.push("calm");
    if (/adventure|thrill|excit|explore|trek|hike|safari/.test(lower)) moods.push("adventurous");
    if (/romantic|couple|love|honeymoon|intimate/.test(lower)) moods.push("romantic");
    if (/family|kids|children|fun|play/.test(lower)) moods.push("family-friendly");
    return moods;
  })();

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (e: any) => {
      let transcript = "";
      for (let i = 0; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript;
      }
      setPrompt(transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const remaining = usageInfo ? usageInfo.limit - usageInfo.imageCount : null;
  const atLimit = remaining !== null && remaining <= 0 && usageInfo?.tier === "free";

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Aero Media Studio
            </CardTitle>
            <CardDescription>Generate tourism visuals with AI — describe your scene</CardDescription>
          </div>
          {usageInfo && (
            <Badge variant={atLimit ? "destructive" : "secondary"} className="text-xs">
              {usageInfo.tier === "free"
                ? `${remaining} / ${usageInfo.limit} free left`
                : `Premium • ${usageInfo.imageCount} created`}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={mediaType === "video"
              ? 'e.g. "Create a 30-second serene sunset video for my Agonda eco-lodge with a relaxed vibe and no crowds"'
              : 'e.g. "Create a serene sunset view from my eco-lodge with calm ocean waves"'}
            className="min-h-[100px] pr-12 bg-background border-border"
            disabled={isGenerating}
          />
          <Button
            size="icon"
            variant={isListening ? "destructive" : "ghost"}
            className="absolute right-2 top-2"
            onClick={toggleVoice}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
        </div>

        <AnimatePresence>
          {detectedMoods.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 flex-wrap"
            >
              <span className="text-xs text-muted-foreground">Detected moods:</span>
              {detectedMoods.map((m) => (
                <Badge key={m} variant="outline" className="text-xs capitalize">
                  {m}
                </Badge>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setMediaType("image")}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm transition-colors ${
                mediaType === "image" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              <Image className="h-4 w-4" /> Image
            </button>
            <button
              onClick={() => setMediaType("video")}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm transition-colors ${
                mediaType === "video" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              <Film className="h-4 w-4" /> Video
            </button>
          </div>

          <AnimatePresence>
            {mediaType === "video" && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="flex items-center gap-2"
              >
                <Label className="text-xs text-muted-foreground whitespace-nowrap">Duration:</Label>
                <Select value={videoDuration} onValueChange={setVideoDuration}>
                  <SelectTrigger className="w-24 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15s</SelectItem>
                    <SelectItem value="30">30s</SelectItem>
                    <SelectItem value="60">60s</SelectItem>
                  </SelectContent>
                </Select>
              </motion.div>
            )}
          </AnimatePresence>

          <Button
            onClick={() => onGenerate(prompt, mediaType, mediaType === "video" ? { duration: parseInt(videoDuration) } : undefined)}
            disabled={!prompt.trim() || isGenerating || atLimit}
            className="flex-1 min-w-[140px]"
          >
            {isGenerating ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> {mediaType === "video" ? "Creating Storyboard..." : "Generating..."}</>
            ) : (
              <><Sparkles className="h-4 w-4" /> Generate {mediaType === "image" ? "Image" : "Video"}</>
            )}
          </Button>
        </div>

        {mediaType === "video" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Video Storyboard Mode</span>
              <Badge variant="outline" className="text-[10px]">Preview</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Generates a 3-frame AI storyboard with opening, mid, and closing shots plus a director's script.
              Connect RunwayML, Luma AI, or Replicate later for full video rendering.
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
