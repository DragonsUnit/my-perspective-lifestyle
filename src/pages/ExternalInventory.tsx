import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Plane, Hotel } from "lucide-react";

export default function ExternalInventory() {
  return (
    <div className="container max-w-5xl py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Global Inventory</h1>
        <p className="text-muted-foreground">Powered by Hotelbeds Bedbank & Duffel — millions of hotels and flights.</p>
      </div>
      <Tabs defaultValue="hotels">
        <TabsList>
          <TabsTrigger value="hotels"><Hotel className="w-4 h-4 mr-2" />Hotels</TabsTrigger>
          <TabsTrigger value="flights"><Plane className="w-4 h-4 mr-2" />Flights</TabsTrigger>
        </TabsList>
        <TabsContent value="hotels"><HotelbedsSearch /></TabsContent>
        <TabsContent value="flights"><DuffelSearch /></TabsContent>
      </Tabs>
    </div>
  );
}

function HotelbedsSearch() {
  const [form, setForm] = useState({ destinationCode: "BCN", checkIn: "", checkOut: "", adults: 2 });
  const [loading, setLoading] = useState(false);
  const [hotels, setHotels] = useState<any[]>([]);

  async function search() {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("hotelbeds-search", { body: form });
      if (error) throw error;
      setHotels(data?.hotels || []);
      if (!data?.hotels?.length) toast.info("No availability for those dates.");
    } catch (e: any) {
      toast.error(e.message || "Search failed");
    } finally { setLoading(false); }
  }

  return (
    <Card className="p-6 mt-4 space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div><Label>Destination code</Label><Input value={form.destinationCode} onChange={(e) => setForm({ ...form, destinationCode: e.target.value.toUpperCase() })} placeholder="BCN" /></div>
        <div><Label>Check-in</Label><Input type="date" value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} /></div>
        <div><Label>Check-out</Label><Input type="date" value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} /></div>
        <div><Label>Adults</Label><Input type="number" min={1} value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} /></div>
      </div>
      <Button onClick={search} disabled={loading || !form.checkIn || !form.checkOut}>
        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Search hotels
      </Button>
      <div className="space-y-3">
        {hotels.map((h) => (
          <div key={h.code} className="p-4 border rounded-lg flex justify-between items-center">
            <div>
              <div className="font-semibold">{h.name?.content || h.name}</div>
              <div className="text-sm text-muted-foreground">{h.destinationName?.content || h.destinationName} · {h.zoneName?.content || h.zoneName}</div>
            </div>
            <div className="text-right">
              <div className="font-bold">{h.minRate} {h.currency}</div>
              <Badge variant="secondary">Bedbank</Badge>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function DuffelSearch() {
  const [form, setForm] = useState({ origin: "LHR", destination: "JFK", departureDate: "", returnDate: "", adults: 1 });
  const [loading, setLoading] = useState(false);
  const [offers, setOffers] = useState<any[]>([]);

  async function search() {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("duffel-flight-search", { body: form });
      if (error) throw error;
      setOffers(data?.offers || []);
      if (!data?.offers?.length) toast.info("No flights found.");
    } catch (e: any) {
      toast.error(e.message || "Search failed");
    } finally { setLoading(false); }
  }

  return (
    <Card className="p-6 mt-4 space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div><Label>From (IATA)</Label><Input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value.toUpperCase() })} /></div>
        <div><Label>To (IATA)</Label><Input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value.toUpperCase() })} /></div>
        <div><Label>Departure</Label><Input type="date" value={form.departureDate} onChange={(e) => setForm({ ...form, departureDate: e.target.value })} /></div>
        <div><Label>Return (optional)</Label><Input type="date" value={form.returnDate} onChange={(e) => setForm({ ...form, returnDate: e.target.value })} /></div>
        <div><Label>Adults</Label><Input type="number" min={1} value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} /></div>
      </div>
      <Button onClick={search} disabled={loading || !form.departureDate}>
        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Search flights
      </Button>
      <div className="space-y-3">
        {offers.map((o) => (
          <div key={o.id} className="p-4 border rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <div className="font-semibold">{o.owner?.name || o.slices?.[0]?.segments?.[0]?.marketing_carrier_name}</div>
              <div className="font-bold">{o.total_amount} {o.total_currency}</div>
            </div>
            {o.slices?.map((s: any, i: number) => (
              <div key={i} className="text-sm text-muted-foreground">
                {s.origin} → {s.destination} · {s.segments?.length} stop(s) · {s.segments?.[0]?.departing_at?.slice(0, 16).replace("T", " ")}
              </div>
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}
