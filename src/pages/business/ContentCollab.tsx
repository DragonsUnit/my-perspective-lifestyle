import { useState, useEffect } from "react";
import { useOutletContext, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Video, Users, CheckCircle, Clock, XCircle, Camera, MessageSquare } from "lucide-react";

interface ContextType { user: any; profile: any; }

interface Collaboration {
  id: string;
  traveler_name: string | null;
  trigger_message: string | null;
  content_type: string;
  status: string;
  media_ids: string[];
  notes: string | null;
  created_at: string;
}

const statusConfig: Record<string, { icon: any; color: string; label: string }> = {
  pending: { icon: Clock, color: "text-amber-500", label: "Pending" },
  accepted: { icon: CheckCircle, color: "text-green-500", label: "Accepted" },
  in_progress: { icon: Video, color: "text-blue-500", label: "In Progress" },
  completed: { icon: CheckCircle, color: "text-green-600", label: "Completed" },
  declined: { icon: XCircle, color: "text-red-500", label: "Declined" },
};

export default function ContentCollab() {
  const { profile } = useOutletContext<ContextType>();
  const [collabs, setCollabs] = useState<Collaboration[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (profile?.id) fetchCollabs();
  }, [profile?.id]);

  const fetchCollabs = async () => {
    setIsLoading(true);
    const { data } = await supabase
      .from("content_collaborations")
      .select("*")
      .eq("business_id", profile.id)
      .order("created_at", { ascending: false });
    if (data) setCollabs(data as Collaboration[]);
    setIsLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("content_collaborations").update({ status }).eq("id", id);
    if (!error) {
      setCollabs(prev => prev.map(c => c.id === id ? { ...c, status } : c));
      toast.success(`Collaboration ${status}`);
    }
  };

  const pending = collabs.filter(c => c.status === "pending").length;
  const active = collabs.filter(c => ["accepted", "in_progress"].includes(c.status)).length;
  const completed = collabs.filter(c => c.status === "completed").length;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Video className="h-7 w-7 text-primary" /> Collaborative Content Co-Creation
        </h1>
        <p className="text-muted-foreground">Joint content creation with travelers via the AI companion</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Pending Requests", value: pending, icon: Clock },
          { label: "Active Collabs", value: active, icon: Users },
          { label: "Completed", value: completed, icon: CheckCircle },
          { label: "Total Content", value: collabs.length, icon: Camera },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card><CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className="h-8 w-8 text-primary opacity-60" />
              </div>
            </CardContent></Card>
          </motion.div>
        ))}
      </div>

      {/* How It Works */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <h3 className="font-semibold mb-3">How Collaborative Content Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <MessageSquare className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">1. Traveler Triggers</p>
                <p className="text-muted-foreground">"Hey Aero, this sunset is magical" — companion detects content moment</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Video className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">2. You Get Notified</p>
                <p className="text-muted-foreground">Accept the request and join a co-creation session in Media Studio</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">3. Co-Edit & Publish</p>
                <p className="text-muted-foreground">Joint editing session produces authentic, shareable content</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Collaborations List */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Collaboration Requests</h2>
        {isLoading ? (
          <div className="grid gap-4">{[1, 2, 3].map(i => <Card key={i}><CardContent className="h-24 animate-pulse bg-muted rounded" /></Card>)}</div>
        ) : collabs.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <Video className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No collaboration requests yet.</p>
            <p className="text-sm mt-1">When travelers create memorable moments at your property, you'll see requests here.</p>
          </CardContent></Card>
        ) : (
          <div className="grid gap-4">
            {collabs.map((collab, i) => {
              const sc = statusConfig[collab.status] || statusConfig.pending;
              const StatusIcon = sc.icon;
              return (
                <motion.div key={collab.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex flex-col md:flex-row md:items-center gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <StatusIcon className={`h-4 w-4 ${sc.color}`} />
                            <Badge variant="outline">{sc.label}</Badge>
                            <Badge variant="secondary">{collab.content_type}</Badge>
                          </div>
                          <p className="font-medium">{collab.traveler_name || "Anonymous Traveler"}</p>
                          {collab.trigger_message && (
                            <p className="text-sm text-muted-foreground mt-1 italic">"{collab.trigger_message}"</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">{new Date(collab.created_at).toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {collab.status === "pending" && (
                            <>
                              <Button size="sm" onClick={() => updateStatus(collab.id, "accepted")}>Accept</Button>
                              <Button size="sm" variant="outline" onClick={() => updateStatus(collab.id, "declined")}>Decline</Button>
                            </>
                          )}
                          {collab.status === "accepted" && (
                            <Button size="sm" asChild>
                              <Link to="/business/media-studio">Open Media Studio</Link>
                            </Button>
                          )}
                          {collab.status === "in_progress" && (
                            <Button size="sm" onClick={() => updateStatus(collab.id, "completed")}>Mark Complete</Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
