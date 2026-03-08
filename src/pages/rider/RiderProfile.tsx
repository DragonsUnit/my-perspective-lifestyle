import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { User, Phone, Bike, Star, Package, Save, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function RiderProfile() {
  const { rider, setRider } = useOutletContext<any>();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: rider.full_name || "",
    phone: rider.phone || "",
    vehicle_type: rider.vehicle_type || "bicycle",
    license_plate: rider.license_plate || "",
  });

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase.from("delivery_riders")
      .update(form).eq("id", rider.id);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else {
      setRider({ ...rider, ...form });
      toast({ title: "Profile updated!" });
    }
    setSaving(false);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <User className="w-5 h-5 text-emerald-500" /> Rider Profile
      </h2>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center bg-emerald-500/10 text-emerald-500">
          <CardContent className="p-4">
            <Package className="w-5 h-5 mx-auto mb-1" />
            <p className="text-xl font-bold">{rider.total_deliveries}</p>
            <p className="text-xs">Deliveries</p>
          </CardContent>
        </Card>
        <Card className="text-center bg-yellow-500/10 text-yellow-500">
          <CardContent className="p-4">
            <Star className="w-5 h-5 mx-auto mb-1" />
            <p className="text-xl font-bold">{rider.rating?.toFixed(1) || "5.0"}</p>
            <p className="text-xs">Rating</p>
          </CardContent>
        </Card>
        <Card className="text-center bg-blue-500/10 text-blue-500">
          <CardContent className="p-4">
            <Bike className="w-5 h-5 mx-auto mb-1" />
            <p className="text-xl font-bold capitalize">{rider.vehicle_type}</p>
            <p className="text-xs">Vehicle</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Edit Profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Full Name</Label>
            <Input value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
          </div>
          <div>
            <Label>Vehicle Type</Label>
            <Select value={form.vehicle_type} onValueChange={v => setForm(p => ({ ...p, vehicle_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bicycle">🚲 Bicycle</SelectItem>
                <SelectItem value="motorcycle">🏍️ Motorcycle</SelectItem>
                <SelectItem value="car">🚗 Car</SelectItem>
                <SelectItem value="scooter">🛵 Scooter</SelectItem>
                <SelectItem value="walking">🚶 Walking</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>License Plate (optional)</Label>
            <Input value={form.license_plate} onChange={e => setForm(p => ({ ...p, license_plate: e.target.value }))} />
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            Save Changes
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
