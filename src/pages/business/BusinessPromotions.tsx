import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { format, isPast, isFuture, isWithinInterval } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Pause,
  Play,
  Copy,
  Tag,
  Percent,
  DollarSign,
  Calendar,
  Users,
  TrendingUp,
  Zap,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import PromotionForm from "@/components/business/PromotionForm";

interface Promotion {
  id: string;
  name: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  code: string | null;
  min_booking_value: number | null;
  max_uses: number | null;
  used_count: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
  service_id: string | null;
  created_at: string;
}

type FilterStatus = "all" | "active" | "scheduled" | "expired" | "paused";

export default function BusinessPromotions() {
  const { profile } = useOutletContext<{ profile: any }>();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);

  useEffect(() => {
    if (profile?.id) {
      fetchPromotions();
    }
  }, [profile?.id]);

  const fetchPromotions = async () => {
    try {
      const { data, error } = await supabase
        .from("business_promotions")
        .select("*")
        .eq("business_id", profile.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPromotions(data || []);
    } catch (error) {
      console.error("Error fetching promotions:", error);
    } finally {
      setLoading(false);
    }
  };

  const getPromotionStatus = (promo: Promotion): FilterStatus => {
    if (!promo.is_active) return "paused";
    const now = new Date();
    const validFrom = new Date(promo.valid_from);
    const validUntil = new Date(promo.valid_until);
    
    if (isPast(validUntil)) return "expired";
    if (isFuture(validFrom)) return "scheduled";
    if (isWithinInterval(now, { start: validFrom, end: validUntil })) return "active";
    return "expired";
  };

  const toggleStatus = async (promo: Promotion) => {
    try {
      const { error } = await supabase
        .from("business_promotions")
        .update({ is_active: !promo.is_active })
        .eq("id", promo.id);

      if (error) throw error;
      
      setPromotions((prev) =>
        prev.map((p) => (p.id === promo.id ? { ...p, is_active: !p.is_active } : p))
      );
      
      toast({
        title: promo.is_active ? "Promotion paused" : "Promotion activated",
      });
    } catch (error) {
      console.error("Error toggling status:", error);
      toast({ title: "Error", description: "Failed to update promotion", variant: "destructive" });
    }
  };

  const deletePromotion = async (id: string) => {
    if (!confirm("Are you sure you want to delete this promotion?")) return;

    try {
      const { error } = await supabase
        .from("business_promotions")
        .delete()
        .eq("id", id);

      if (error) throw error;
      setPromotions((prev) => prev.filter((p) => p.id !== id));
      toast({ title: "Promotion deleted" });
    } catch (error) {
      console.error("Error deleting promotion:", error);
      toast({ title: "Error", description: "Failed to delete promotion", variant: "destructive" });
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Code copied!", description: code });
  };

  const filteredPromotions = promotions.filter((promo) => {
    const matchesSearch = promo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      promo.code?.toLowerCase().includes(searchQuery.toLowerCase());
    const status = getPromotionStatus(promo);
    const matchesFilter = filterStatus === "all" || status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const getStatusBadge = (promo: Promotion) => {
    const status = getPromotionStatus(promo);
    switch (status) {
      case "active":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Active</Badge>;
      case "scheduled":
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Scheduled</Badge>;
      case "expired":
        return <Badge className="bg-gray-500/10 text-gray-600 border-gray-500/20">Expired</Badge>;
      case "paused":
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">Paused</Badge>;
      default:
        return null;
    }
  };

  // Stats
  const activeCount = promotions.filter((p) => getPromotionStatus(p) === "active").length;
  const totalUsage = promotions.reduce((sum, p) => sum + p.used_count, 0);
  const avgDiscount = promotions.length > 0
    ? promotions.reduce((sum, p) => sum + p.discount_value, 0) / promotions.length
    : 0;

  const openEditForm = (promo: Promotion) => {
    setEditingPromotion(promo);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingPromotion(null);
  };

  const handleFormSuccess = () => {
    closeForm();
    fetchPromotions();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold">Promotions</h1>
          <p className="text-muted-foreground">Create and manage discount codes and offers</p>
        </div>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Promotion
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <Zap className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Promotions</p>
                <p className="text-2xl font-bold">{activeCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <Tag className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Promotions</p>
                <p className="text-2xl font-bold">{promotions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Redemptions</p>
                <p className="text-2xl font-bold">{totalUsage}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-500/10">
                <Percent className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg. Discount</p>
                <p className="text-2xl font-bold">{avgDiscount.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search promotions or codes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {(["all", "active", "scheduled", "paused", "expired"] as FilterStatus[]).map((status) => (
                <Button
                  key={status}
                  variant={filterStatus === status ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStatus(status)}
                  className="capitalize"
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Promotions Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-4">
                <div className="h-6 bg-muted animate-pulse rounded" />
                <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                <div className="h-10 bg-muted animate-pulse rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredPromotions.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="max-w-sm mx-auto">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Tag className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-2">No promotions yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first promotion to attract more customers.
            </p>
            <Button onClick={() => setIsFormOpen(true)}>Create Promotion</Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPromotions.map((promo, index) => (
            <motion.div
              key={promo.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{promo.name}</CardTitle>
                      {promo.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {promo.description}
                        </p>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditForm(promo)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleStatus(promo)}>
                          {promo.is_active ? (
                            <>
                              <Pause className="w-4 h-4 mr-2" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4 mr-2" />
                              Activate
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => deletePromotion(promo.id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Discount display */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5">
                    <div className="flex items-center gap-2">
                      {promo.discount_type === "percentage" ? (
                        <Percent className="w-5 h-5 text-primary" />
                      ) : (
                        <DollarSign className="w-5 h-5 text-primary" />
                      )}
                      <span className="text-2xl font-bold text-primary">
                        {promo.discount_type === "percentage" 
                          ? `${promo.discount_value}%` 
                          : `$${promo.discount_value}`}
                      </span>
                      <span className="text-sm text-muted-foreground">off</span>
                    </div>
                    {getStatusBadge(promo)}
                  </div>

                  {/* Promo code */}
                  {promo.code && (
                    <div className="flex items-center justify-between p-2 rounded-lg border border-dashed">
                      <code className="font-mono text-sm font-semibold">{promo.code}</code>
                      <Button variant="ghost" size="sm" onClick={() => copyCode(promo.code!)}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  )}

                  {/* Validity period */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {format(new Date(promo.valid_from), "MMM d")} - {format(new Date(promo.valid_until), "MMM d, yyyy")}
                    </span>
                  </div>

                  {/* Usage tracking */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Usage</span>
                      <span className="font-medium">
                        {promo.used_count} {promo.max_uses ? `/ ${promo.max_uses}` : "uses"}
                      </span>
                    </div>
                    {promo.max_uses && (
                      <Progress 
                        value={(promo.used_count / promo.max_uses) * 100} 
                        className="h-2"
                      />
                    )}
                  </div>

                  {/* Minimum booking value */}
                  {promo.min_booking_value && promo.min_booking_value > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Min. booking: ${promo.min_booking_value}
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={isFormOpen} onOpenChange={closeForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPromotion ? "Edit Promotion" : "Create New Promotion"}
            </DialogTitle>
          </DialogHeader>
          <PromotionForm
            businessId={profile?.id}
            initialData={editingPromotion ? {
              ...editingPromotion,
              valid_from: new Date(editingPromotion.valid_from),
              valid_until: new Date(editingPromotion.valid_until),
              discount_type: editingPromotion.discount_type as "percentage" | "fixed",
            } : undefined}
            onSuccess={handleFormSuccess}
            onCancel={closeForm}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
