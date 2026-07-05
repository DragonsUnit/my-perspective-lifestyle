import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  UtensilsCrossed, Star, Clock, MapPin, Phone, Heart, ShoppingCart, Plus, Minus,
  Bike, ShoppingBag, ChevronLeft, Flame, Leaf, AlertTriangle, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { Money } from "@/components/Money";

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  image_url: string | null;
  is_available: boolean;
  is_popular: boolean;
  is_spicy: boolean;
  spice_level: number;
  calories: number | null;
  prep_time_minutes: number | null;
  allergens: string[];
  dietary_tags: string[];
  mood_tags: string[];
  category_id: string | null;
  average_rating: number;
}

interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  specialInstructions: string;
}

interface Category {
  id: string;
  name: string;
  description: string | null;
}

export default function RestaurantDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");

  useEffect(() => {
    if (id) fetchAll();
  }, [id]);

  const fetchAll = async () => {
    const [restRes, menuRes, catRes, revRes] = await Promise.all([
      supabase.from("food_restaurants").select("*").eq("id", id).single(),
      supabase.from("food_menu_items").select("*").eq("restaurant_id", id).eq("is_available", true).order("sort_order"),
      supabase.from("food_menu_categories").select("*").eq("restaurant_id", id).eq("is_active", true).order("sort_order"),
      supabase.from("food_reviews").select("*").eq("restaurant_id", id).order("created_at", { ascending: false }).limit(20),
    ]);
    if (restRes.data) setRestaurant(restRes.data);
    if (menuRes.data) setMenuItems(menuRes.data as MenuItem[]);
    if (catRes.data) setCategories(catRes.data as Category[]);
    if (revRes.data) setReviews(revRes.data);
    setLoading(false);
  };

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.menuItem.id === item.id);
      if (existing) return prev.map(c => c.menuItem.id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { menuItem: item, quantity: 1, specialInstructions: "" }];
    });
    toast({ title: `${item.name} added to cart` });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart(prev => prev.map(c => {
      if (c.menuItem.id !== itemId) return c;
      const newQty = c.quantity + delta;
      return newQty <= 0 ? null! : { ...c, quantity: newQty };
    }).filter(Boolean));
  };

  const cartTotal = cart.reduce((sum, c) => sum + c.menuItem.price * c.quantity, 0);
  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);

  const filteredMenu = activeCategory === "all" ? menuItems : menuItems.filter(m => m.category_id === activeCategory);

  if (loading) return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex items-center justify-center pt-32">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    </div>
  );

  if (!restaurant) return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex flex-col items-center justify-center pt-32 gap-4">
        <UtensilsCrossed className="w-16 h-16 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Restaurant not found</h2>
        <Button onClick={() => navigate("/food")}>Back to Food Hub</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Banner */}
      <div className="relative h-64 md:h-80 mt-16">
        {restaurant.cover_image ? (
          <img src={restaurant.cover_image} alt={restaurant.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
            <UtensilsCrossed className="w-20 h-20 text-primary/30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 max-w-6xl mx-auto">
          <Button variant="ghost" size="sm" onClick={() => navigate("/food")} className="mb-3">
            <ChevronLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                {restaurant.is_hidden_gem && <Badge className="bg-accent text-accent-foreground">✨ Hidden Gem</Badge>}
                {restaurant.is_featured && <Badge className="bg-secondary text-secondary-foreground">🔥 Featured</Badge>}
              </div>
              <h1 className="text-3xl md:text-4xl font-display font-bold">{restaurant.name}</h1>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Star className="w-4 h-4 text-primary fill-primary" /> {restaurant.average_rating?.toFixed(1)} ({restaurant.total_reviews})</span>
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> ~{restaurant.avg_prep_time_minutes}min</span>
                {restaurant.address && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {restaurant.city}</span>}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" className="rounded-full">
                <Heart className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Info Badges */}
        <div className="flex flex-wrap gap-3 mb-8">
          {restaurant.cuisine_type?.map((c: string, i: number) => (
            <Badge key={i} variant="outline">{c}</Badge>
          ))}
          {restaurant.delivery_available && (
            <Badge variant="secondary"><Bike className="w-3 h-3 mr-1" /> Delivery {restaurant.delivery_fee > 0 ? `$${restaurant.delivery_fee}` : "Free"}</Badge>
          )}
          {restaurant.pickup_available && (
            <Badge variant="secondary"><ShoppingBag className="w-3 h-3 mr-1" /> Pickup</Badge>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Menu */}
          <div>
            <Tabs defaultValue="menu">
              <TabsList className="mb-6">
                <TabsTrigger value="menu">Menu</TabsTrigger>
                <TabsTrigger value="reviews">Reviews ({reviews.length})</TabsTrigger>
                <TabsTrigger value="info">Info</TabsTrigger>
              </TabsList>

              <TabsContent value="menu" className="space-y-4">
                {/* Category Filter */}
                <div className="flex gap-2 overflow-x-auto pb-2">
                  <Button variant={activeCategory === "all" ? "default" : "outline"} size="sm" className="rounded-xl whitespace-nowrap"
                    onClick={() => setActiveCategory("all")}>All</Button>
                  {categories.map(cat => (
                    <Button key={cat.id} variant={activeCategory === cat.id ? "default" : "outline"} size="sm"
                      className="rounded-xl whitespace-nowrap" onClick={() => setActiveCategory(cat.id)}>
                      {cat.name}
                    </Button>
                  ))}
                </div>

                {filteredMenu.length === 0 ? (
                  <Card className="p-8 text-center">
                    <UtensilsCrossed className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No menu items available yet</p>
                  </Card>
                ) : (
                  <div className="grid gap-3">
                    {filteredMenu.map(item => {
                      const inCart = cart.find(c => c.menuItem.id === item.id);
                      return (
                        <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                          <Card className="overflow-hidden hover:shadow-md transition-shadow">
                            <div className="flex">
                              {item.image_url && (
                                <div className="w-28 h-28 md:w-36 md:h-36 shrink-0">
                                  <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                                </div>
                              )}
                              <CardContent className="flex-1 p-4 flex flex-col justify-between">
                                <div>
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <h4 className="font-semibold flex items-center gap-2">
                                        {item.name}
                                        {item.is_popular && <Badge className="bg-secondary/20 text-secondary text-xs">🔥 Popular</Badge>}
                                        {item.is_spicy && <Flame className="w-3.5 h-3.5 text-red-500" />}
                                      </h4>
                                      {item.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.description}</p>}
                                    </div>
                                    <span className="font-bold text-primary whitespace-nowrap ml-3">
                                      {item.currency === "USD" ? "$" : item.currency}{item.price.toFixed(2)}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1 mt-2">
                                    {item.dietary_tags?.map((t, i) => (
                                      <Badge key={i} variant="outline" className="text-[10px] py-0"><Leaf className="w-2.5 h-2.5 mr-0.5" />{t}</Badge>
                                    ))}
                                    {item.allergens?.length > 0 && (
                                      <Badge variant="outline" className="text-[10px] py-0 text-amber-600 border-amber-300">
                                        <AlertTriangle className="w-2.5 h-2.5 mr-0.5" /> {item.allergens.join(", ")}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center justify-between mt-3">
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    {item.calories && <span>{item.calories} cal</span>}
                                    {item.prep_time_minutes && <span>~{item.prep_time_minutes}min</span>}
                                  </div>
                                  {inCart ? (
                                    <div className="flex items-center gap-2">
                                      <Button size="icon" variant="outline" className="h-8 w-8 rounded-full"
                                        onClick={() => updateQuantity(item.id, -1)}>
                                        <Minus className="w-3 h-3" />
                                      </Button>
                                      <span className="font-semibold text-sm w-6 text-center">{inCart.quantity}</span>
                                      <Button size="icon" className="h-8 w-8 rounded-full"
                                        onClick={() => updateQuantity(item.id, 1)}>
                                        <Plus className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <Button size="sm" className="rounded-xl" onClick={() => addToCart(item)}>
                                      <Plus className="w-3 h-3 mr-1" /> Add
                                    </Button>
                                  )}
                                </div>
                              </CardContent>
                            </div>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reviews" className="space-y-4">
                {reviews.length === 0 ? (
                  <Card className="p-8 text-center">
                    <Star className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No reviews yet. Be the first!</p>
                  </Card>
                ) : reviews.map(rev => (
                  <Card key={rev.id} className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex">{Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < rev.rating ? "text-primary fill-primary" : "text-muted"}`} />
                      ))}</div>
                      <span className="text-xs text-muted-foreground">{new Date(rev.created_at).toLocaleDateString()}</span>
                      {rev.is_verified && <Badge variant="outline" className="text-xs">Verified</Badge>}
                    </div>
                    {rev.title && <p className="font-medium text-sm">{rev.title}</p>}
                    {rev.content && <p className="text-sm text-muted-foreground mt-1">{rev.content}</p>}
                    {rev.owner_reply && (
                      <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <p className="text-xs font-medium text-primary">Owner Response</p>
                        <p className="text-sm text-muted-foreground mt-1">{rev.owner_reply}</p>
                      </div>
                    )}
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="info">
                <Card className="p-6 space-y-4">
                  {restaurant.description && <p className="text-muted-foreground">{restaurant.description}</p>}
                  {restaurant.address && (
                    <div className="flex items-center gap-2 text-sm"><MapPin className="w-4 h-4 text-primary" /> {restaurant.address}, {restaurant.city}</div>
                  )}
                  {restaurant.phone && (
                    <div className="flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-primary" /> {restaurant.phone}</div>
                  )}
                  {restaurant.min_order_amount > 0 && (
                    <p className="text-sm text-muted-foreground">Minimum order: <Money amount={restaurant.min_order_amount} /></p>
                  )}
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Cart Sidebar */}
          <div className="lg:sticky lg:top-24 h-fit">
            <Card className="border-2 border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShoppingCart className="w-5 h-5 text-primary" />
                  Your Order {cartCount > 0 && <Badge>{cartCount}</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {cart.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Your cart is empty</p>
                ) : (
                  <>
                    {cart.map(c => (
                      <div key={c.menuItem.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{c.menuItem.name}</p>
                          <p className="text-xs text-muted-foreground"><Money amount={c.menuItem.price} /> × {c.quantity}</p>
                        </div>
                        <div className="flex items-center gap-1.5 ml-3">
                          <Button size="icon" variant="outline" className="h-6 w-6 rounded-full"
                            onClick={() => updateQuantity(c.menuItem.id, -1)}>
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="text-sm w-5 text-center">{c.quantity}</span>
                          <Button size="icon" variant="outline" className="h-6 w-6 rounded-full"
                            onClick={() => updateQuantity(c.menuItem.id, 1)}>
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                        <Money amount={c.menuItem.price * c.quantity} className="font-semibold text-sm ml-3" />
                      </div>
                    ))}
                    <div className="pt-3 border-t border-border space-y-2">
                      <div className="flex justify-between text-sm"><span>Subtotal</span><Money amount={cartTotal} /></div>
                      {restaurant.delivery_available && restaurant.delivery_fee > 0 && (
                        <div className="flex justify-between text-sm"><span>Delivery Fee</span><Money amount={restaurant.delivery_fee} /></div>
                      )}
                      <div className="flex justify-between font-bold text-lg pt-2 border-t border-border">
                        <span>Total</span>
                        <Money amount={cartTotal + (restaurant.delivery_fee || 0)} className="text-primary" />
                      </div>
                    </div>
                    <div className="grid gap-2 pt-2">
                      {restaurant.pickup_available && (
                        <Button className="w-full rounded-xl" onClick={() => navigate(`/food/checkout?restaurant=${id}&type=pickup`)}>
                          <ShoppingBag className="w-4 h-4 mr-2" /> Pickup Order
                        </Button>
                      )}
                      {restaurant.delivery_available && (
                        <Button variant="outline" className="w-full rounded-xl" onClick={() => navigate(`/food/checkout?restaurant=${id}&type=delivery`)}>
                          <Bike className="w-4 h-4 mr-2" /> Delivery Order
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
