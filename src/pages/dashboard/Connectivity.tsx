import { useState } from "react";
import { motion } from "framer-motion";
import { Wifi, Shield, Globe, Zap, Check, Download, QrCode, Signal, Lock, MapPin, Plus, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";

interface EsimPlan {
  id: string;
  country: string;
  flag: string;
  region: string;
  data: string;
  validity: string;
  price: number;
  network: string;
  popular?: boolean;
}

interface VpnServer {
  id: string;
  country: string;
  flag: string;
  city: string;
  ping: number;
  load: number;
  streaming: boolean;
  recommended?: boolean;
}

const ESIM_PLANS: EsimPlan[] = [
  { id: "1", country: "Japan", flag: "🇯🇵", region: "Asia", data: "5GB", validity: "30 days", price: 16, network: "SoftBank / KDDI", popular: true },
  { id: "2", country: "Japan", flag: "🇯🇵", region: "Asia", data: "10GB", validity: "30 days", price: 26, network: "SoftBank / KDDI" },
  { id: "3", country: "Thailand", flag: "🇹🇭", region: "Asia", data: "3GB", validity: "15 days", price: 8, network: "AIS / DTAC", popular: true },
  { id: "4", country: "United States", flag: "🇺🇸", region: "Americas", data: "10GB", validity: "30 days", price: 22, network: "T-Mobile" },
  { id: "5", country: "United Kingdom", flag: "🇬🇧", region: "Europe", data: "5GB", validity: "30 days", price: 14, network: "EE / Vodafone" },
  { id: "6", country: "France", flag: "🇫🇷", region: "Europe", data: "5GB", validity: "30 days", price: 13, network: "Orange" },
  { id: "7", country: "Indonesia", flag: "🇮🇩", region: "Asia", data: "8GB", validity: "30 days", price: 11, network: "Telkomsel" },
  { id: "8", country: "Europe (39 countries)", flag: "🇪🇺", region: "Europe", data: "10GB", validity: "30 days", price: 29, network: "Multi-carrier", popular: true },
  { id: "9", country: "Global (130+ countries)", flag: "🌍", region: "Global", data: "20GB", validity: "30 days", price: 69, network: "Multi-carrier" },
  { id: "10", country: "UAE", flag: "🇦🇪", region: "Middle East", data: "5GB", validity: "15 days", price: 18, network: "Etisalat" },
  { id: "11", country: "Australia", flag: "🇦🇺", region: "Oceania", data: "10GB", validity: "30 days", price: 24, network: "Telstra" },
  { id: "12", country: "Mexico", flag: "🇲🇽", region: "Americas", data: "5GB", validity: "30 days", price: 12, network: "Telcel" },
];

const VPN_SERVERS: VpnServer[] = [
  { id: "1", country: "Singapore", flag: "🇸🇬", city: "Singapore", ping: 12, load: 24, streaming: true, recommended: true },
  { id: "2", country: "Japan", flag: "🇯🇵", city: "Tokyo", ping: 28, load: 45, streaming: true, recommended: true },
  { id: "3", country: "United States", flag: "🇺🇸", city: "New York", ping: 142, load: 67, streaming: true },
  { id: "4", country: "United States", flag: "🇺🇸", city: "Los Angeles", ping: 168, load: 52, streaming: true },
  { id: "5", country: "United Kingdom", flag: "🇬🇧", city: "London", ping: 98, load: 38, streaming: true },
  { id: "6", country: "Germany", flag: "🇩🇪", city: "Frankfurt", ping: 105, load: 41, streaming: true },
  { id: "7", country: "Netherlands", flag: "🇳🇱", city: "Amsterdam", ping: 110, load: 33, streaming: true },
  { id: "8", country: "Switzerland", flag: "🇨🇭", city: "Zurich", ping: 118, load: 22, streaming: true },
  { id: "9", country: "Australia", flag: "🇦🇺", city: "Sydney", ping: 88, load: 56, streaming: false },
  { id: "10", country: "Canada", flag: "🇨🇦", city: "Toronto", ping: 156, load: 29, streaming: true },
  { id: "11", country: "France", flag: "🇫🇷", city: "Paris", ping: 102, load: 47, streaming: true },
  { id: "12", country: "Hong Kong", flag: "🇭🇰", city: "Hong Kong", ping: 32, load: 61, streaming: false },
];

const REGIONS = ["All", "Asia", "Europe", "Americas", "Middle East", "Oceania", "Global"];

export default function Connectivity() {
  const [region, setRegion] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [purchased, setPurchased] = useState<EsimPlan | null>(null);
  const [connectedServer, setConnectedServer] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);

  const filteredPlans = ESIM_PLANS.filter(
    (p) =>
      (region === "All" || p.region === region) &&
      p.country.toLowerCase().includes(search.toLowerCase())
  );

  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const p = ESIM_PLANS.find((x) => x.id === id);
    return sum + (p ? p.price * qty : 0);
  }, 0);

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const updateCart = (id: string, delta: number) => {
    setCart((c) => {
      const next = (c[id] || 0) + delta;
      const copy = { ...c };
      if (next <= 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const checkout = () => {
    const firstId = Object.keys(cart)[0];
    const plan = ESIM_PLANS.find((p) => p.id === firstId);
    if (!plan) return;
    setPurchased(plan);
    setCart({});
    toast.success("eSIM purchased — QR code ready");
  };

  const connect = (server: VpnServer) => {
    if (connectedServer === server.id) {
      setConnectedServer(null);
      toast.info(`Disconnected from ${server.city}`);
      return;
    }
    setConnecting(server.id);
    setTimeout(() => {
      setConnecting(null);
      setConnectedServer(server.id);
      toast.success(`Connected to ${server.city}, ${server.country}`);
    }, 1200);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-accent/10 to-primary/5 border border-border p-6 md:p-8"
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Globe className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Stay Connected, Anywhere</h1>
            <p className="text-sm text-muted-foreground">eSIM data plans + global VPN for safe travel</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <Badge variant="secondary" className="gap-1"><Zap className="w-3 h-3" /> Instant activation</Badge>
          <Badge variant="secondary" className="gap-1"><Shield className="w-3 h-3" /> No roaming fees</Badge>
          <Badge variant="secondary" className="gap-1"><Signal className="w-3 h-3" /> 130+ countries</Badge>
        </div>
      </motion.div>

      <Tabs defaultValue="esim" className="w-full">
        <TabsList className="grid grid-cols-2 w-full max-w-md">
          <TabsTrigger value="esim" className="gap-2"><Wifi className="w-4 h-4" /> eSIM Plans</TabsTrigger>
          <TabsTrigger value="vpn" className="gap-2"><Shield className="w-4 h-4" /> Travel VPN</TabsTrigger>
        </TabsList>

        {/* eSIM Tab */}
        <TabsContent value="esim" className="space-y-4 mt-6">
          <div className="flex flex-col md:flex-row gap-3 md:items-center">
            <Input
              placeholder="Search country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="md:max-w-xs"
            />
            <div className="flex gap-2 flex-wrap">
              {REGIONS.map((r) => (
                <Button
                  key={r}
                  size="sm"
                  variant={region === r ? "default" : "outline"}
                  onClick={() => setRegion(r)}
                  className="rounded-full"
                >
                  {r}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlans.map((plan, i) => (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card className="relative h-full hover:shadow-lg transition-shadow">
                  {plan.popular && (
                    <Badge className="absolute -top-2 right-4 bg-accent text-accent-foreground">Popular</Badge>
                  )}
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{plan.flag}</span>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base truncate">{plan.country}</CardTitle>
                        <CardDescription className="text-xs">{plan.network}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold">${plan.price}</span>
                      <span className="text-xs text-muted-foreground">USD</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Download className="w-3.5 h-3.5" /> {plan.data}
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Zap className="w-3.5 h-3.5" /> {plan.validity}
                      </div>
                    </div>
                    {cart[plan.id] ? (
                      <div className="flex items-center justify-between gap-2">
                        <Button size="icon" variant="outline" onClick={() => updateCart(plan.id, -1)}>
                          <Minus className="w-3.5 h-3.5" />
                        </Button>
                        <span className="font-semibold">{cart[plan.id]}</span>
                        <Button size="icon" variant="outline" onClick={() => updateCart(plan.id, 1)}>
                          <Plus className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <Button className="w-full" onClick={() => updateCart(plan.id, 1)}>
                        Add to cart
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Sticky checkout bar */}
          {cartCount > 0 && (
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:w-96 z-40"
            >
              <Card className="shadow-2xl border-primary/30">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">{cartCount} plan{cartCount > 1 ? "s" : ""}</p>
                    <p className="text-xl font-bold">${cartTotal}</p>
                  </div>
                  <Button size="lg" onClick={checkout} className="gap-2">
                    <QrCode className="w-4 h-4" /> Checkout
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </TabsContent>

        {/* VPN Tab */}
        <TabsContent value="vpn" className="space-y-4 mt-6">
          {/* Connection status */}
          <Card className={connectedServer ? "border-green-500/40 bg-green-500/5" : ""}>
            <CardContent className="p-5 flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${connectedServer ? "bg-green-500/20" : "bg-muted"}`}>
                <Lock className={`w-7 h-7 ${connectedServer ? "text-green-500" : "text-muted-foreground"}`} />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  {connectedServer ? "Protected & encrypted" : "Not connected"}
                </p>
                <p className="text-lg font-bold">
                  {connectedServer
                    ? VPN_SERVERS.find((s) => s.id === connectedServer)?.city + ", " + VPN_SERVERS.find((s) => s.id === connectedServer)?.country
                    : "Choose a server below"}
                </p>
              </div>
              {connectedServer && (
                <Badge className="bg-green-500 text-white">
                  <span className="w-2 h-2 rounded-full bg-white mr-1.5 animate-pulse" /> Active
                </Badge>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {VPN_SERVERS.map((server, i) => {
              const isConnected = connectedServer === server.id;
              const isConnecting = connecting === server.id;
              return (
                <motion.div
                  key={server.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Card className={`h-full transition-all ${isConnected ? "border-primary shadow-lg" : "hover:shadow-md"}`}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-3xl">{server.flag}</span>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{server.city}</p>
                            <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {server.country}
                            </p>
                          </div>
                        </div>
                        {server.recommended && (
                          <Badge variant="secondary" className="text-[10px]">Best</Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-muted-foreground">Ping</p>
                          <p className="font-bold">{server.ping}ms</p>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-muted-foreground">Load</p>
                          <p className={`font-bold ${server.load < 40 ? "text-green-500" : server.load < 60 ? "text-yellow-500" : "text-orange-500"}`}>
                            {server.load}%
                          </p>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-muted-foreground">Stream</p>
                          <p className="font-bold">{server.streaming ? "✓" : "—"}</p>
                        </div>
                      </div>

                      <Button
                        className="w-full"
                        variant={isConnected ? "outline" : "default"}
                        onClick={() => connect(server)}
                        disabled={isConnecting}
                      >
                        {isConnecting ? "Connecting..." : isConnected ? "Disconnect" : "Connect"}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* QR Dialog */}
      <Dialog open={!!purchased} onOpenChange={(o) => !o && setPurchased(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-500" /> eSIM Ready
            </DialogTitle>
            <DialogDescription>
              Scan this QR code with your phone's camera to install the eSIM for {purchased?.country}.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="w-56 h-56 bg-white rounded-2xl flex items-center justify-center border-4 border-primary/20">
              <div className="grid grid-cols-8 gap-0.5 p-3">
                {Array.from({ length: 64 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-5 h-5 ${Math.random() > 0.5 ? "bg-foreground" : "bg-transparent"}`}
                  />
                ))}
              </div>
            </div>
            <div className="text-center">
              <p className="font-bold text-lg">{purchased?.flag} {purchased?.country}</p>
              <p className="text-sm text-muted-foreground">{purchased?.data} · {purchased?.validity}</p>
            </div>
            <Button onClick={() => setPurchased(null)} className="w-full">Done</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
