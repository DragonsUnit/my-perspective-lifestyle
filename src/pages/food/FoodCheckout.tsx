import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ShoppingBag, Bike, MapPin, Clock, CreditCard, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Header } from "@/components/Header";

export default function FoodCheckout() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const orderType = params.get("type") || "pickup";
  const { toast } = useToast();

  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast({ title: "Please sign in to place an order", variant: "destructive" });
        navigate("/auth");
        return;
      }

      const restaurantId = params.get("restaurant");
      if (!restaurantId) throw new Error("No restaurant selected");

      const { data, error } = await supabase.from("food_orders").insert({
        user_id: session.user.id,
        restaurant_id: restaurantId,
        order_type: orderType,
        subtotal: 0,
        delivery_fee: 0,
        total: 0,
        special_instructions: specialInstructions || null,
        delivery_address: orderType === "delivery" ? deliveryAddress : null,
        status: "pending",
        payment_status: "pending",
      }).select().single();

      if (error) throw error;

      toast({ title: "Order placed!", description: `Order #${data.order_number} has been submitted` });
      navigate("/food/orders");
    } catch (e: any) {
      toast({ title: "Order failed", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="max-w-2xl mx-auto px-4 pt-24 pb-16">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4">
          <ChevronLeft className="w-4 h-4 mr-1" /> Back
        </Button>

        <h1 className="text-3xl font-display font-bold mb-6">Checkout</h1>

        <div className="space-y-6">
          {/* Order Type */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                {orderType === "delivery" ? <Bike className="w-5 h-5 text-primary" /> : <ShoppingBag className="w-5 h-5 text-primary" />}
                {orderType === "delivery" ? "Delivery" : "Pickup"} Order
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {orderType === "delivery" && (
                <div>
                  <label className="text-sm font-medium mb-2 block">Delivery Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Enter your delivery address" value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)}
                      className="pl-10" />
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-2 block">Special Instructions</label>
                <Textarea placeholder="Any special requests? (allergies, preferences...)" value={specialInstructions}
                  onChange={e => setSpecialInstructions(e.target.value)} rows={3} />
              </div>
            </CardContent>
          </Card>

          {/* Payment placeholder */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" /> Payment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 rounded-xl bg-muted/50 text-center">
                <p className="text-sm text-muted-foreground">Payment will be processed securely at pickup/delivery</p>
              </div>
            </CardContent>
          </Card>

          <motion.div whileTap={{ scale: 0.98 }}>
            <Button className="w-full h-14 text-lg rounded-2xl" onClick={handlePlaceOrder} disabled={submitting || (orderType === "delivery" && !deliveryAddress)}>
              {submitting ? (
                <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : (
                <>Place Order</>
              )}
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
