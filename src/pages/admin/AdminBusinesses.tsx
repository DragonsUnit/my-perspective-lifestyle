import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Building2, CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "@/hooks/use-toast";

interface Business {
  id: string;
  business_name: string;
  email: string;
  business_type: string;
  verification_status: string;
  total_revenue: number;
  total_bookings: number;
  created_at: string;
  city: string | null;
  country: string | null;
}

export default function AdminBusinesses() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchBusinesses();
  }, []);

  const fetchBusinesses = async () => {
    const { data } = await supabase
      .from("business_profiles")
      .select("*")
      .order("created_at", { ascending: false });
    setBusinesses(data || []);
    setLoading(false);
  };

  const updateVerification = async (id: string, status: string) => {
    const { error } = await supabase
      .from("business_profiles")
      .update({ verification_status: status as any })
      .eq("id", id);
    
    if (error) {
      toast({ title: "Error", description: "Failed to update verification", variant: "destructive" });
      return;
    }
    
    toast({ title: "Updated", description: `Business ${status}` });
    fetchBusinesses();
  };

  const filtered = businesses.filter(b =>
    !search || b.business_name.toLowerCase().includes(search.toLowerCase()) || b.email.toLowerCase().includes(search.toLowerCase())
  );

  const statusColor = (status: string) => {
    switch (status) {
      case "verified": case "premium": return "default";
      case "basic": return "secondary";
      default: return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold">Business Management</h2>
          <p className="text-muted-foreground">{businesses.length} registered businesses</p>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search businesses..." value={search} onChange={(e) => setSearch(e.target.value)} className="border-0 bg-transparent focus-visible:ring-0 h-8 w-60" />
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Business</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Revenue</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 w-20 bg-muted animate-pulse rounded" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No businesses found</TableCell></TableRow>
            ) : (
              filtered.map((biz) => (
                <TableRow key={biz.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{biz.business_name}</p>
                        <p className="text-xs text-muted-foreground">{biz.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">{biz.business_type.replace("_", " ")}</TableCell>
                  <TableCell className="text-muted-foreground">{[biz.city, biz.country].filter(Boolean).join(", ") || "—"}</TableCell>
                  <TableCell className="font-medium">${Number(biz.total_revenue).toLocaleString()}</TableCell>
                  <TableCell><Badge variant={statusColor(biz.verification_status) as any} className="capitalize">{biz.verification_status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {biz.verification_status === "pending" && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => updateVerification(biz.id, "verified")} className="h-8 w-8 p-0 text-primary">
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => updateVerification(biz.id, "pending")} className="h-8 w-8 p-0 text-destructive">
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
