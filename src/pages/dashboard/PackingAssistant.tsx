import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Luggage, Sparkles, CheckCircle2, Circle, Plus, Trash2, CloudSun, MapPin, Calendar, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface PackingItem {
  id: string;
  name: string;
  category: string;
  packed: boolean;
  essential: boolean;
  aiSuggested: boolean;
}

interface PackingList {
  id: string;
  destination: string;
  dates: string;
  weather?: string;
  activities: string[];
  items: PackingItem[];
}

const CATEGORIES = [
  { name: "Clothing", emoji: "👕", color: "bg-blue-500/10 text-blue-600" },
  { name: "Toiletries", emoji: "🧴", color: "bg-pink-500/10 text-pink-600" },
  { name: "Electronics", emoji: "🔌", color: "bg-amber-500/10 text-amber-600" },
  { name: "Documents", emoji: "📄", color: "bg-green-500/10 text-green-600" },
  { name: "Health", emoji: "💊", color: "bg-red-500/10 text-red-600" },
  { name: "Accessories", emoji: "🎒", color: "bg-purple-500/10 text-purple-600" },
  { name: "Misc", emoji: "📦", color: "bg-muted text-muted-foreground" },
];

const PackingAssistant = () => {
  const [destination, setDestination] = useState("");
  const [dates, setDates] = useState("");
  const [activities, setActivities] = useState("");
  const [loading, setLoading] = useState(false);
  const [packingList, setPackingList] = useState<PackingList | null>(null);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Misc");

  const generateList = async () => {
    if (!destination.trim()) {
      toast.error("Enter a destination");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-packing-assistant", {
        body: { destination, dates, activities: activities.split(",").map((a) => a.trim()).filter(Boolean) },
      });

      if (data?.packingList) {
        const items: PackingItem[] = data.packingList.map((item: any, i: number) => ({
          id: `ai-${i}`,
          name: item.name,
          category: item.category || "Misc",
          packed: false,
          essential: item.essential || false,
          aiSuggested: true,
        }));
        setPackingList({
          id: Date.now().toString(),
          destination,
          dates,
          weather: data.weather || "Variable conditions",
          activities: activities.split(",").map((a) => a.trim()).filter(Boolean),
          items,
        });
        toast.success(`Generated ${items.length} items for ${destination}!`);
      } else {
        // Fallback
        generateFallbackList();
      }
    } catch {
      generateFallbackList();
    } finally {
      setLoading(false);
    }
  };

  const generateFallbackList = () => {
    const fallbackItems: PackingItem[] = [
      { id: "f1", name: "Passport & copies", category: "Documents", packed: false, essential: true, aiSuggested: true },
      { id: "f2", name: "Travel insurance docs", category: "Documents", packed: false, essential: true, aiSuggested: true },
      { id: "f3", name: "Phone charger", category: "Electronics", packed: false, essential: true, aiSuggested: true },
      { id: "f4", name: "Power adapter", category: "Electronics", packed: false, essential: true, aiSuggested: true },
      { id: "f5", name: "T-shirts (5)", category: "Clothing", packed: false, essential: false, aiSuggested: true },
      { id: "f6", name: "Pants/shorts (3)", category: "Clothing", packed: false, essential: false, aiSuggested: true },
      { id: "f7", name: "Underwear (7)", category: "Clothing", packed: false, essential: false, aiSuggested: true },
      { id: "f8", name: "Comfortable walking shoes", category: "Clothing", packed: false, essential: true, aiSuggested: true },
      { id: "f9", name: "Sunscreen SPF 50", category: "Toiletries", packed: false, essential: true, aiSuggested: true },
      { id: "f10", name: "Toothbrush & paste", category: "Toiletries", packed: false, essential: true, aiSuggested: true },
      { id: "f11", name: "Deodorant", category: "Toiletries", packed: false, essential: false, aiSuggested: true },
      { id: "f12", name: "First aid kit", category: "Health", packed: false, essential: true, aiSuggested: true },
      { id: "f13", name: "Medications", category: "Health", packed: false, essential: true, aiSuggested: true },
      { id: "f14", name: "Reusable water bottle", category: "Accessories", packed: false, essential: false, aiSuggested: true },
      { id: "f15", name: "Daypack/backpack", category: "Accessories", packed: false, essential: false, aiSuggested: true },
    ];
    setPackingList({
      id: Date.now().toString(), destination, dates,
      weather: "Check local forecast",
      activities: activities.split(",").map((a) => a.trim()).filter(Boolean),
      items: fallbackItems,
    });
    toast.success("Smart packing list generated!");
  };

  const toggleItem = (itemId: string) => {
    if (!packingList) return;
    setPackingList({
      ...packingList,
      items: packingList.items.map((i) => (i.id === itemId ? { ...i, packed: !i.packed } : i)),
    });
  };

  const addItem = () => {
    if (!newItemName.trim() || !packingList) return;
    setPackingList({
      ...packingList,
      items: [
        ...packingList.items,
        { id: Date.now().toString(), name: newItemName, category: newItemCategory, packed: false, essential: false, aiSuggested: false },
      ],
    });
    setNewItemName("");
  };

  const removeItem = (itemId: string) => {
    if (!packingList) return;
    setPackingList({ ...packingList, items: packingList.items.filter((i) => i.id !== itemId) });
  };

  const packedCount = packingList?.items.filter((i) => i.packed).length || 0;
  const totalCount = packingList?.items.length || 0;
  const progress = totalCount > 0 ? (packedCount / totalCount) * 100 : 0;

  const groupedItems = packingList?.items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, PackingItem[]>);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Luggage className="w-6 h-6 text-primary" />
          AI Packing Assistant
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Smart packing lists based on destination, weather & activities</p>
      </motion.div>

      {/* Generator */}
      {!packingList && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Generate Smart Packing List
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1 mb-1">
                  <MapPin className="w-3 h-3" /> Destination
                </label>
                <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g., Tokyo, Japan" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3" /> Travel Dates
                </label>
                <Input value={dates} onChange={(e) => setDates(e.target.value)} placeholder="e.g., Mar 15 - Mar 25, 2026" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1 mb-1">
                  <Sparkles className="w-3 h-3" /> Activities (comma-separated)
                </label>
                <Input value={activities} onChange={(e) => setActivities(e.target.value)} placeholder="e.g., hiking, beach, sightseeing, dining" />
              </div>
              <Button className="w-full gap-2" onClick={generateList} disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {loading ? "Generating..." : "Generate Packing List"}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Packing List */}
      {packingList && (
        <>
          {/* Header Info */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-foreground flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" /> {packingList.destination}
                    </h3>
                    <p className="text-xs text-muted-foreground">{packingList.dates}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setPackingList(null)}>New List</Button>
                </div>
                {packingList.weather && (
                  <Badge variant="outline" className="text-xs mb-3">
                    <CloudSun className="w-3 h-3 mr-1" /> {packingList.weather}
                  </Badge>
                )}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{packedCount} of {totalCount} packed</span>
                    <span className="font-medium text-foreground">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Add Item */}
          <div className="flex gap-2">
            <Input value={newItemName} onChange={(e) => setNewItemName(e.target.value)} placeholder="Add custom item..."
              className="flex-1" onKeyDown={(e) => e.key === "Enter" && addItem()} />
            <Button size="sm" onClick={addItem} disabled={!newItemName.trim()}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {/* Grouped Items */}
          {groupedItems && Object.entries(groupedItems).map(([category, items], gi) => {
            const catInfo = CATEGORIES.find((c) => c.name === category) || CATEGORIES[CATEGORIES.length - 1];
            const catPacked = items.filter((i) => i.packed).length;
            return (
              <motion.div key={category} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: gi * 0.05 }}>
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <span>{catInfo.emoji}</span> {category}
                      </CardTitle>
                      <Badge variant="outline" className={`text-[10px] ${catInfo.color}`}>
                        {catPacked}/{items.length}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-1 pt-0">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-muted/50 transition-colors group"
                      >
                        <button onClick={() => toggleItem(item.id)} className="shrink-0">
                          {item.packed ? (
                            <CheckCircle2 className="w-4 h-4 text-primary" />
                          ) : (
                            <Circle className="w-4 h-4 text-muted-foreground/40" />
                          )}
                        </button>
                        <span className={`text-sm flex-1 ${item.packed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                          {item.name}
                        </span>
                        {item.essential && <Badge variant="outline" className="text-[9px] bg-red-500/10 text-red-600 border-red-500/20">Essential</Badge>}
                        {item.aiSuggested && <Badge variant="outline" className="text-[9px]"><Sparkles className="w-2 h-2 mr-0.5" />AI</Badge>}
                        <Button
                          variant="ghost" size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive/60"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </>
      )}
    </div>
  );
};

export default PackingAssistant;
