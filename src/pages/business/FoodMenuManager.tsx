import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import {
  UtensilsCrossed, Plus, Pencil, Trash2, Eye, EyeOff, Flame, Leaf,
  Image as ImageIcon, Loader2, GripVertical, FolderPlus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  is_popular: boolean;
  is_spicy: boolean;
  calories: number | null;
  prep_time_minutes: number | null;
  allergens: string[];
  dietary_tags: string[];
  category_id: string | null;
}

interface Category {
  id: string;
  name: string;
  sort_order: number;
}

export default function FoodMenuManager() {
  const context = useOutletContext<any>();
  const { toast } = useToast();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showItemDialog, setShowItemDialog] = useState(false);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [saving, setSaving] = useState(false);

  // Item form
  const [form, setForm] = useState({
    name: "", description: "", price: "", image_url: "", category_id: "",
    is_spicy: false, is_popular: false, calories: "", prep_time_minutes: "",
    allergens: "", dietary_tags: "",
  });

  const [catForm, setCatForm] = useState({ name: "" });

  useEffect(() => { fetchData(); }, [context?.profile?.id]);

  const fetchData = async () => {
    if (!context?.profile?.id) return;
    const { data: rest } = await supabase.from("food_restaurants").select("*").eq("business_id", context.profile.id).single();
    if (rest) {
      setRestaurant(rest);
      const [itemsRes, catsRes] = await Promise.all([
        supabase.from("food_menu_items").select("*").eq("restaurant_id", rest.id).order("sort_order"),
        supabase.from("food_menu_categories").select("*").eq("restaurant_id", rest.id).order("sort_order"),
      ]);
      if (itemsRes.data) setItems(itemsRes.data as MenuItem[]);
      if (catsRes.data) setCategories(catsRes.data as Category[]);
    }
    setLoading(false);
  };

  const handleCreateRestaurant = async () => {
    if (!context?.profile?.id) return;
    const { data, error } = await supabase.from("food_restaurants").insert({
      business_id: context.profile.id,
      name: context.profile.business_name || "My Restaurant",
    }).select().single();
    if (!error && data) {
      setRestaurant(data);
      toast({ title: "Restaurant created!" });
    }
  };

  const openItemForm = (item?: MenuItem) => {
    if (item) {
      setEditingItem(item);
      setForm({
        name: item.name, description: item.description || "", price: item.price.toString(),
        image_url: item.image_url || "", category_id: item.category_id || "",
        is_spicy: item.is_spicy, is_popular: item.is_popular,
        calories: item.calories?.toString() || "", prep_time_minutes: item.prep_time_minutes?.toString() || "",
        allergens: item.allergens?.join(", ") || "", dietary_tags: item.dietary_tags?.join(", ") || "",
      });
    } else {
      setEditingItem(null);
      setForm({ name: "", description: "", price: "", image_url: "", category_id: "",
        is_spicy: false, is_popular: false, calories: "", prep_time_minutes: "", allergens: "", dietary_tags: "" });
    }
    setShowItemDialog(true);
  };

  const saveItem = async () => {
    if (!form.name || !form.price) { toast({ title: "Name and price required", variant: "destructive" }); return; }
    setSaving(true);
    const payload = {
      restaurant_id: restaurant.id,
      name: form.name,
      description: form.description || null,
      price: parseFloat(form.price),
      image_url: form.image_url || null,
      category_id: form.category_id || null,
      is_spicy: form.is_spicy,
      is_popular: form.is_popular,
      calories: form.calories ? parseInt(form.calories) : null,
      prep_time_minutes: form.prep_time_minutes ? parseInt(form.prep_time_minutes) : null,
      allergens: form.allergens ? form.allergens.split(",").map(s => s.trim()).filter(Boolean) : [],
      dietary_tags: form.dietary_tags ? form.dietary_tags.split(",").map(s => s.trim()).filter(Boolean) : [],
    };

    const { error } = editingItem
      ? await supabase.from("food_menu_items").update(payload).eq("id", editingItem.id)
      : await supabase.from("food_menu_items").insert(payload);

    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else { toast({ title: editingItem ? "Item updated" : "Item added" }); setShowItemDialog(false); fetchData(); }
    setSaving(false);
  };

  const toggleAvailability = async (item: MenuItem) => {
    await supabase.from("food_menu_items").update({ is_available: !item.is_available }).eq("id", item.id);
    fetchData();
  };

  const deleteItem = async (id: string) => {
    await supabase.from("food_menu_items").delete().eq("id", id);
    fetchData();
    toast({ title: "Item deleted" });
  };

  const saveCategory = async () => {
    if (!catForm.name) return;
    await supabase.from("food_menu_categories").insert({ restaurant_id: restaurant.id, name: catForm.name });
    setShowCategoryDialog(false);
    setCatForm({ name: "" });
    fetchData();
    toast({ title: "Category added" });
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (!restaurant) return (
    <div className="text-center py-16">
      <UtensilsCrossed className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
      <h2 className="text-xl font-bold mb-2">Set Up Your Food Menu</h2>
      <p className="text-muted-foreground mb-6">Create your restaurant profile to start managing your food menu</p>
      <Button onClick={handleCreateRestaurant}>Create Restaurant</Button>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <UtensilsCrossed className="w-6 h-6 text-primary" /> Food Menu
          </h2>
          <p className="text-muted-foreground text-sm">{restaurant.name} · {items.length} items</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
            <DialogTrigger asChild>
              <Button variant="outline"><FolderPlus className="w-4 h-4 mr-2" /> Category</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Category</DialogTitle></DialogHeader>
              <Input placeholder="Category name" value={catForm.name} onChange={e => setCatForm({ name: e.target.value })} />
              <Button onClick={saveCategory}>Save Category</Button>
            </DialogContent>
          </Dialog>
          <Button onClick={() => openItemForm()}><Plus className="w-4 h-4 mr-2" /> Add Dish</Button>
        </div>
      </div>

      {/* Category sections */}
      {categories.length > 0 && categories.map(cat => {
        const catItems = items.filter(i => i.category_id === cat.id);
        if (catItems.length === 0) return null;
        return (
          <div key={cat.id}>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              {cat.name} <Badge variant="outline">{catItems.length}</Badge>
            </h3>
            <div className="grid gap-3">
              {catItems.map(item => <MenuItemRow key={item.id} item={item} onEdit={() => openItemForm(item)} onToggle={() => toggleAvailability(item)} onDelete={() => deleteItem(item.id)} />)}
            </div>
          </div>
        );
      })}

      {/* Uncategorized */}
      {items.filter(i => !i.category_id).length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3">Uncategorized</h3>
          <div className="grid gap-3">
            {items.filter(i => !i.category_id).map(item => (
              <MenuItemRow key={item.id} item={item} onEdit={() => openItemForm(item)} onToggle={() => toggleAvailability(item)} onDelete={() => deleteItem(item.id)} />
            ))}
          </div>
        </div>
      )}

      {items.length === 0 && (
        <Card className="p-8 text-center">
          <UtensilsCrossed className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No menu items yet. Add your first dish!</p>
        </Card>
      )}

      {/* Add/Edit Item Dialog */}
      <Dialog open={showItemDialog} onOpenChange={setShowItemDialog}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit" : "Add"} Menu Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Dish name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <Textarea placeholder="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Price *" type="number" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
              <Select value={form.category_id} onValueChange={v => setForm(f => ({ ...f, category_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Input placeholder="Image URL" value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Calories" type="number" value={form.calories} onChange={e => setForm(f => ({ ...f, calories: e.target.value }))} />
              <Input placeholder="Prep time (min)" type="number" value={form.prep_time_minutes} onChange={e => setForm(f => ({ ...f, prep_time_minutes: e.target.value }))} />
            </div>
            <Input placeholder="Allergens (comma separated)" value={form.allergens} onChange={e => setForm(f => ({ ...f, allergens: e.target.value }))} />
            <Input placeholder="Dietary tags (comma separated)" value={form.dietary_tags} onChange={e => setForm(f => ({ ...f, dietary_tags: e.target.value }))} />
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.is_spicy} onCheckedChange={v => setForm(f => ({ ...f, is_spicy: v }))} /> Spicy
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.is_popular} onCheckedChange={v => setForm(f => ({ ...f, is_popular: v }))} /> Popular
              </label>
            </div>
            <Button className="w-full" onClick={saveItem} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editingItem ? "Update" : "Add"} Dish
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function MenuItemRow({ item, onEdit, onToggle, onDelete }: {
  item: MenuItem; onEdit: () => void; onToggle: () => void; onDelete: () => void;
}) {
  return (
    <Card className={`${!item.is_available ? "opacity-60" : ""}`}>
      <CardContent className="p-3 flex items-center gap-3">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
          {item.image_url ? <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" /> :
            <div className="flex items-center justify-center h-full"><UtensilsCrossed className="w-6 h-6 text-muted-foreground" /></div>}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-sm truncate">{item.name}</h4>
            {item.is_popular && <Badge className="bg-secondary/20 text-secondary text-[10px]">Popular</Badge>}
            {item.is_spicy && <Flame className="w-3 h-3 text-red-500" />}
          </div>
          <p className="text-xs text-muted-foreground truncate">{item.description}</p>
          <div className="flex gap-1 mt-1">
            {item.dietary_tags?.slice(0, 2).map((t, i) => <Badge key={i} variant="outline" className="text-[9px] py-0">{t}</Badge>)}
          </div>
        </div>
        <span className="font-bold text-primary text-sm">${item.price.toFixed(2)}</span>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onToggle}>
            {item.is_available ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onEdit}>
            <Pencil className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={onDelete}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
