import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { 
  Calendar as CalendarIcon, 
  Clock, 
  DollarSign, 
  Plus, 
  Trash2,
  Sparkles,
  Loader2
} from "lucide-react";
import { format, addDays, isSameDay, parseISO } from "date-fns";
import { toast } from "@/hooks/use-toast";

interface Service {
  id: string;
  title: string;
  base_price: number;
}

interface Availability {
  id: string;
  service_id: string;
  date: string;
  available_slots: number;
  booked_slots: number;
  custom_price: number | null;
  is_blocked: boolean;
  notes: string | null;
}

export default function SmartAvailability() {
  const { profile } = useOutletContext<{ profile: any }>();
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<string>("");
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [optimizing, setOptimizing] = useState(false);

  // Bulk edit state
  const [bulkSlots, setBulkSlots] = useState<string>("1");
  const [bulkPrice, setBulkPrice] = useState<string>("");
  const [bulkBlocked, setBulkBlocked] = useState(false);

  useEffect(() => {
    if (profile?.id) {
      fetchServices();
    }
  }, [profile?.id]);

  useEffect(() => {
    if (selectedService) {
      fetchAvailability();
    }
  }, [selectedService]);

  const fetchServices = async () => {
    try {
      const { data } = await supabase
        .from("business_services")
        .select("id, title, base_price")
        .eq("business_id", profile.id)
        .eq("status", "active");

      setServices(data || []);
      if (data && data.length > 0) {
        setSelectedService(data[0].id);
      }
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    try {
      const startDate = new Date();
      const endDate = addDays(startDate, 90);

      const { data } = await supabase
        .from("service_availability")
        .select("*")
        .eq("service_id", selectedService)
        .gte("date", format(startDate, "yyyy-MM-dd"))
        .lte("date", format(endDate, "yyyy-MM-dd"));

      setAvailability(data || []);
    } catch (error) {
      console.error("Error fetching availability:", error);
    }
  };

  const getDateAvailability = (date: Date) => {
    return availability.find((a) => isSameDay(parseISO(a.date), date));
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;
    
    setSelectedDates((prev) => {
      const exists = prev.some((d) => isSameDay(d, date));
      if (exists) {
        return prev.filter((d) => !isSameDay(d, date));
      }
      return [...prev, date];
    });
  };

  const applyBulkChanges = async () => {
    if (selectedDates.length === 0) {
      toast({
        title: "No dates selected",
        description: "Please select dates to update",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const updates = selectedDates.map((date) => ({
        service_id: selectedService,
        date: format(date, "yyyy-MM-dd"),
        available_slots: parseInt(bulkSlots) || 1,
        custom_price: bulkPrice ? parseFloat(bulkPrice) : null,
        is_blocked: bulkBlocked,
      }));

      // Upsert availability
      const { error } = await supabase
        .from("service_availability")
        .upsert(updates, { onConflict: "service_id,date" });

      if (error) throw error;

      await fetchAvailability();
      setSelectedDates([]);

      toast({
        title: "Availability Updated",
        description: `Updated ${updates.length} dates`,
      });
    } catch (error) {
      console.error("Error updating availability:", error);
      toast({
        title: "Error",
        description: "Failed to update availability",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const optimizeAvailability = async () => {
    setOptimizing(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/smart-availability`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            service_id: selectedService,
            business_type: profile.business_type,
          }),
        }
      );

      if (!response.ok) throw new Error("Optimization failed");

      const data = await response.json();
      
      toast({
        title: "Optimization Complete",
        description: data.message || "AI has optimized your availability",
      });

      await fetchAvailability();
    } catch (error) {
      console.error("Error optimizing:", error);
      toast({
        title: "Optimization Failed",
        description: "Could not optimize availability",
        variant: "destructive",
      });
    } finally {
      setOptimizing(false);
    }
  };

  const selectedServiceData = services.find((s) => s.id === selectedService);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold">Smart Availability</h1>
          <p className="text-muted-foreground">Manage your calendar and optimize scheduling with AI</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={optimizeAvailability} disabled={optimizing || !selectedService}>
            {optimizing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            AI Optimize
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : services.length === 0 ? (
        <Card className="p-8 text-center">
          <CalendarIcon className="w-12 h-12 mx-auto text-muted-foreground/50" />
          <p className="mt-4 text-muted-foreground">No active services</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Select Service</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <Select value={selectedService} onValueChange={setSelectedService}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a service" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.title} - ${service.base_price}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5" />
                  Availability Calendar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="multiple"
                  selected={selectedDates}
                  onSelect={(dates) => setSelectedDates(dates || [])}
                  className="rounded-md border"
                  fromDate={new Date()}
                  toDate={addDays(new Date(), 90)}
                  modifiers={{
                    blocked: availability.filter((a) => a.is_blocked).map((a) => parseISO(a.date)),
                    hasCustomPrice: availability
                      .filter((a) => a.custom_price !== null)
                      .map((a) => parseISO(a.date)),
                    fullyBooked: availability
                      .filter((a) => a.booked_slots >= a.available_slots)
                      .map((a) => parseISO(a.date)),
                  }}
                  modifiersStyles={{
                    blocked: { backgroundColor: "hsl(var(--destructive) / 0.2)", color: "hsl(var(--destructive))" },
                    hasCustomPrice: { backgroundColor: "hsl(var(--primary) / 0.2)" },
                    fullyBooked: { backgroundColor: "hsl(var(--muted))", opacity: 0.5 },
                  }}
                />
                <div className="mt-4 flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-destructive/20" />
                    <span>Blocked</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-primary/20" />
                    <span>Custom Price</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-muted" />
                    <span>Fully Booked</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bulk Edit Panel */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Bulk Edit</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {selectedDates.length} date(s) selected
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Available Slots</Label>
                  <Input
                    type="number"
                    min="0"
                    value={bulkSlots}
                    onChange={(e) => setBulkSlots(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Custom Price (optional)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={selectedServiceData?.base_price?.toString()}
                      value={bulkPrice}
                      onChange={(e) => setBulkPrice(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Leave empty to use base price: ${selectedServiceData?.base_price}
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <Label htmlFor="blocked">Block these dates</Label>
                  <Switch
                    id="blocked"
                    checked={bulkBlocked}
                    onCheckedChange={setBulkBlocked}
                  />
                </div>

                <Button
                  className="w-full"
                  onClick={applyBulkChanges}
                  disabled={saving || selectedDates.length === 0}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Apply to {selectedDates.length} Date(s)
                </Button>
              </CardContent>
            </Card>

            {/* Selected Dates Details */}
            {selectedDates.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Selected Dates</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {selectedDates.map((date) => {
                      const avail = getDateAvailability(date);
                      return (
                        <div
                          key={date.toISOString()}
                          className="flex items-center justify-between p-2 rounded-lg bg-muted/50 text-sm"
                        >
                          <span>{format(date, "MMM d, yyyy")}</span>
                          {avail && (
                            <div className="flex items-center gap-2">
                              {avail.is_blocked ? (
                                <Badge variant="destructive" className="text-xs">Blocked</Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs">
                                  {avail.booked_slots}/{avail.available_slots}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => setSelectedDates([])}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Clear Selection
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
