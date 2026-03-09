import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera, Upload, Sparkles, MapPin, Clock, Shield, Star,
  ChevronDown, ChevronUp, Lightbulb, Globe, X, Loader2,
  Eye, History as HistoryIcon, ImageIcon, AlertTriangle, Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DiscoveryResult {
  mainSubject: string;
  category: string;
  confidence: number;
  title: string;
  description: string;
  facts: string[];
  history: string | null;
  travelTips: string[];
  culturalContext: string | null;
  relatedPlaces: { name: string; reason: string }[];
  moodTags: string[];
  dangerLevel: "safe" | "caution" | "danger";
  dangerNote: string | null;
  funFact: string;
  bestTimeToVisit: string | null;
  nearbyAttractions: string[];
  localName: string | null;
  priceRange: string | null;
  accessibility: string | null;
  photographyTips: string;
}

interface HistoryItem {
  id: string;
  imageUrl: string;
  result: DiscoveryResult;
  timestamp: Date;
}

const CATEGORY_ICONS: Record<string, string> = {
  landmark: "🏛️", food: "🍽️", nature: "🌿", art: "🎨",
  architecture: "🏗️", animal: "🦁", plant: "🌺", sign: "📜",
  object: "📦", scene: "🌅", person: "👤", vehicle: "🚗", unknown: "❓",
};

const DANGER_COLORS: Record<string, string> = {
  safe: "bg-green-500/10 text-green-600 border-green-500/20",
  caution: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  danger: "bg-destructive/10 text-destructive border-destructive/20",
};

const SnapDiscover = () => {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [result, setResult] = useState<DiscoveryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["facts", "tips"]));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const toggleSection = (key: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const handleImageCapture = useCallback(async (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      setCapturedImage(base64);
      setResult(null);
      setLoading(true);

      try {
        const { data, error } = await supabase.functions.invoke("ai-snap-discover", {
          body: { imageBase64: base64 },
        });

        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        const discoveryResult = data.result as DiscoveryResult;
        setResult(discoveryResult);

        setHistory(prev => [{
          id: crypto.randomUUID(),
          imageUrl: base64,
          result: discoveryResult,
          timestamp: new Date(),
        }, ...prev].slice(0, 20));

        toast.success(`Discovered: ${discoveryResult.title}`);
      } catch (err: any) {
        console.error("Snap & Discover error:", err);
        toast.error(err.message || "Failed to analyze image");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageCapture(file);
    e.target.value = "";
  };

  const reset = () => {
    setCapturedImage(null);
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Eye className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">Snap & Discover</h1>
              <p className="text-[10px] text-muted-foreground">Point. Snap. Know everything.</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={() => setShowHistory(!showHistory)}
          >
            <HistoryIcon className="w-5 h-5" />
            {history.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-secondary text-[9px] text-secondary-foreground flex items-center justify-center font-bold">
                {history.length}
              </span>
            )}
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* History Panel */}
        <AnimatePresence>
          {showHistory && history.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border-border/50">
                <CardContent className="p-3">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Recent Discoveries</p>
                  <ScrollArea className="max-h-32">
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {history.map(h => (
                        <button
                          key={h.id}
                          onClick={() => { setCapturedImage(h.imageUrl); setResult(h.result); setShowHistory(false); }}
                          className="shrink-0 group relative"
                        >
                          <img src={h.imageUrl} alt="" className="w-16 h-16 rounded-lg object-cover border border-border/50 group-hover:border-primary transition-colors" />
                          <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[8px] px-1 py-0.5 rounded-b-lg truncate">
                            {h.result.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Capture Area */}
        {!capturedImage ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-border/50 overflow-hidden">
              <CardContent className="p-0">
                <div className="aspect-[4/3] bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 flex flex-col items-center justify-center gap-6 p-8">
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 3, repeat: Infinity }}
                    className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center"
                  >
                    <Camera className="w-10 h-10 text-primary" />
                  </motion.div>
                  <div className="text-center">
                    <h2 className="text-xl font-bold text-foreground mb-1">What do you see?</h2>
                    <p className="text-sm text-muted-foreground max-w-xs">
                      Take a photo of anything — a building, food, sign, animal, plant — and I'll tell you everything about it
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      onClick={() => cameraInputRef.current?.click()}
                      className="bg-gradient-to-r from-primary to-primary/80 gap-2 rounded-xl"
                    >
                      <Camera className="w-4 h-4" /> Take Photo
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="gap-2 rounded-xl"
                    >
                      <Upload className="w-4 h-4" /> Upload
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {/* Captured Image */}
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="relative rounded-2xl overflow-hidden border border-border/50">
                <img src={capturedImage} alt="Captured" className="w-full aspect-[4/3] object-cover" />
                <div className="absolute top-3 right-3 flex gap-2">
                  <Button size="icon" variant="ghost" onClick={reset} className="bg-black/40 text-white hover:bg-black/60 h-8 w-8">
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                {loading && (
                  <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    >
                      <Sparkles className="w-8 h-8 text-secondary" />
                    </motion.div>
                    <p className="text-white text-sm font-medium">Analyzing everything...</p>
                    <div className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <motion.div
                          key={i}
                          className="w-2 h-2 rounded-full bg-secondary"
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {result && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-12">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{CATEGORY_ICONS[result.category] || "❓"}</span>
                      <div>
                        <h2 className="text-white font-bold text-lg leading-tight">{result.title}</h2>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="secondary" className="text-[10px] h-5 bg-white/20 text-white border-0">
                            {result.category}
                          </Badge>
                          <span className="text-white/70 text-[10px]">{result.confidence}% confident</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Results */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {/* Safety Alert */}
                  {result.dangerLevel !== "safe" && (
                    <Card className={cn("border", DANGER_COLORS[result.dangerLevel])}>
                      <CardContent className="p-3 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold">
                            {result.dangerLevel === "caution" ? "⚠️ Caution" : "🚨 Danger"}
                          </p>
                          <p className="text-xs mt-0.5">{result.dangerNote}</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Description */}
                  <Card className="border-border/50">
                    <CardContent className="p-4">
                      <p className="text-sm text-foreground leading-relaxed">{result.description}</p>
                      {result.localName && (
                        <div className="mt-2 flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Local name: </span>
                          <span className="text-xs font-semibold text-foreground">{result.localName}</span>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {result.moodTags.map(tag => (
                          <Badge key={tag} variant="outline" className="text-[10px] h-5 rounded-full">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Fun Fact Highlight */}
                  <Card className="border-secondary/30 bg-secondary/5">
                    <CardContent className="p-3 flex items-start gap-2">
                      <Lightbulb className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] font-bold text-secondary uppercase tracking-wider">Fun Fact</p>
                        <p className="text-sm text-foreground mt-0.5">{result.funFact}</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Collapsible Sections */}
                  <CollapsibleSection
                    title="Fascinating Facts"
                    icon={<Star className="w-4 h-4 text-primary" />}
                    sectionKey="facts"
                    expanded={expandedSections}
                    onToggle={toggleSection}
                  >
                    <ul className="space-y-2">
                      {result.facts.map((fact, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] flex items-center justify-center shrink-0 mt-0.5 font-bold">
                            {i + 1}
                          </span>
                          <span className="text-sm text-foreground">{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </CollapsibleSection>

                  {result.history && (
                    <CollapsibleSection
                      title="History"
                      icon={<HistoryIcon className="w-4 h-4 text-primary" />}
                      sectionKey="history"
                      expanded={expandedSections}
                      onToggle={toggleSection}
                    >
                      <p className="text-sm text-foreground">{result.history}</p>
                    </CollapsibleSection>
                  )}

                  {result.travelTips.length > 0 && (
                    <CollapsibleSection
                      title="Travel Tips"
                      icon={<MapPin className="w-4 h-4 text-primary" />}
                      sectionKey="tips"
                      expanded={expandedSections}
                      onToggle={toggleSection}
                    >
                      <ul className="space-y-1.5">
                        {result.travelTips.map((tip, i) => (
                          <li key={i} className="text-sm text-foreground flex items-start gap-1.5">
                            <span className="text-secondary">•</span>
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </CollapsibleSection>
                  )}

                  {result.culturalContext && (
                    <CollapsibleSection
                      title="Cultural Context"
                      icon={<Globe className="w-4 h-4 text-primary" />}
                      sectionKey="culture"
                      expanded={expandedSections}
                      onToggle={toggleSection}
                    >
                      <p className="text-sm text-foreground">{result.culturalContext}</p>
                    </CollapsibleSection>
                  )}

                  {/* Meta Info Row */}
                  <div className="grid grid-cols-2 gap-3">
                    {result.bestTimeToVisit && (
                      <Card className="border-border/50">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-1.5 mb-1">
                            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">Best Time</span>
                          </div>
                          <p className="text-xs text-foreground">{result.bestTimeToVisit}</p>
                        </CardContent>
                      </Card>
                    )}
                    {result.priceRange && (
                      <Card className="border-border/50">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="text-xs">💰</span>
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">Price</span>
                          </div>
                          <p className="text-xs text-foreground">{result.priceRange}</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {result.photographyTips && (
                    <Card className="border-border/50">
                      <CardContent className="p-3 flex items-start gap-2">
                        <ImageIcon className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">📸 Photography Tip</p>
                          <p className="text-xs text-foreground mt-0.5">{result.photographyTips}</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {result.relatedPlaces.length > 0 && (
                    <Card className="border-border/50">
                      <CardContent className="p-3">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Related Places</p>
                        <div className="space-y-2">
                          {result.relatedPlaces.map((place, i) => (
                            <div key={i} className="flex items-start gap-2">
                              <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                              <div>
                                <p className="text-sm font-medium text-foreground">{place.name}</p>
                                <p className="text-xs text-muted-foreground">{place.reason}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Scan Again */}
                  <div className="flex gap-3 pt-2">
                    <Button onClick={() => cameraInputRef.current?.click()} className="flex-1 gap-2 rounded-xl bg-gradient-to-r from-primary to-primary/80">
                      <Camera className="w-4 h-4" /> Snap Again
                    </Button>
                    <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1 gap-2 rounded-xl">
                      <Upload className="w-4 h-4" /> Upload
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Hidden File Inputs */}
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFileChange} />
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
    </div>
  );
};

/* Collapsible Section Component */
const CollapsibleSection = ({
  title, icon, sectionKey, expanded, onToggle, children,
}: {
  title: string; icon: React.ReactNode; sectionKey: string;
  expanded: Set<string>; onToggle: (key: string) => void;
  children: React.ReactNode;
}) => {
  const isOpen = expanded.has(sectionKey);
  return (
    <Card className="border-border/50">
      <button
        onClick={() => onToggle(sectionKey)}
        className="w-full flex items-center justify-between p-3 text-left"
      >
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sm font-semibold text-foreground">{title}</span>
        </div>
        {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
};

export default SnapDiscover;
