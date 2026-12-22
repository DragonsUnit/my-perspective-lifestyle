import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Clock, Wifi, WifiOff } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { SecureAvatarImage } from "@/components/SecureAvatarImage";

interface UserLocation {
  id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  city: string | null;
  country: string | null;
  updated_at: string;
  profile?: {
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
}

export default function AdminLocationTracker() {
  const [locations, setLocations] = useState<UserLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchLocations = async () => {
    const { data: locs } = await supabase
      .from("user_locations")
      .select("*")
      .order("updated_at", { ascending: false });

    if (!locs) { setLoading(false); return; }

    // Fetch profiles for all user_ids
    const userIds = locs.map(l => l.user_id);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, full_name, email, avatar_url")
      .in("user_id", userIds);

    const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

    setLocations(locs.map(l => ({
      ...l,
      profile: profileMap.get(l.user_id) || undefined,
    })));
    setLoading(false);
  };

  useEffect(() => {
    fetchLocations();

    // Realtime subscription
    const channel = supabase
      .channel("admin_locations_rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "user_locations" }, () => {
        fetchLocations();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const isOnline = (updatedAt: string) => {
    const diff = Date.now() - new Date(updatedAt).getTime();
    return diff < 5 * 60 * 1000; // 5 minutes
  };

  const filtered = locations.filter(l => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      l.profile?.full_name?.toLowerCase().includes(s) ||
      l.profile?.email?.toLowerCase().includes(s) ||
      l.city?.toLowerCase().includes(s) ||
      l.country?.toLowerCase().includes(s)
    );
  });

  const onlineCount = locations.filter(l => isOnline(l.updated_at)).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <MapPin className="w-6 h-6 text-primary" />
            Location Tracker
          </h2>
          <p className="text-muted-foreground">
            {locations.length} tracked users · <span className="text-green-500 font-medium">{onlineCount} online</span>
          </p>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-0 bg-transparent focus-visible:ring-0 h-8 w-64"
          />
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-2xl p-4">
          <p className="text-sm text-muted-foreground">Total Tracked</p>
          <p className="text-2xl font-bold">{locations.length}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4">
          <p className="text-sm text-muted-foreground">Online Now</p>
          <p className="text-2xl font-bold text-green-500">{onlineCount}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4">
          <p className="text-sm text-muted-foreground">Offline</p>
          <p className="text-2xl font-bold text-muted-foreground">{locations.length - onlineCount}</p>
        </div>
      </div>

      {/* Location Table */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Coordinates</TableHead>
              <TableHead>City / Country</TableHead>
              <TableHead>Accuracy</TableHead>
              <TableHead>Last Update</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 w-24 bg-muted animate-pulse rounded" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No location data found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((loc) => {
                const online = isOnline(loc.updated_at);
                return (
                  <TableRow key={loc.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                          <SecureAvatarImage
                            src={loc.profile?.avatar_url}
                            alt=""
                            className="w-9 h-9 rounded-full object-cover"
                            fallback={<MapPin className="w-4 h-4 text-primary" />}
                          />
                        </div>
                        <div>
                          <span className="font-medium block">{loc.profile?.full_name || "Unknown"}</span>
                          <span className="text-xs text-muted-foreground">{loc.profile?.email || "—"}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {online ? (
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                          <Wifi className="w-3 h-3 mr-1" /> Online
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <WifiOff className="w-3 h-3 mr-1" /> Offline
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {loc.city || loc.country ? `${loc.city || ""}${loc.city && loc.country ? ", " : ""}${loc.country || ""}` : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {loc.accuracy ? `±${Math.round(Number(loc.accuracy))}m` : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground text-sm">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(loc.updated_at), { addSuffix: true })}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
