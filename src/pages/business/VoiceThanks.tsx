import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Heart, MessageCircle, Sparkles, Loader2, Plus, Send, Video, CheckCircle, Clock, Star } from "lucide-react";
import { toast } from "sonner";

interface FeedbackLoop {
  id: string;
  customer_name: string;
  customer_email: string | null;
  feedback_text: string;
  sentiment: string;
  sentiment_score: number;
  thank_you_message: string | null;
  partner_reply: string | null;
  co_creation_invited: boolean;
  co_creation_status: string;
  status: string;
  created_at: string;
}

const SENTIMENT_MAP: Record<string, { emoji: string; color: string }> = {
  very_positive: { emoji: "💖", color: "text-pink-500" },
  positive: { emoji: "😊", color: "text-green-500" },
  neutral: { emoji: "😐", color: "text-muted-foreground" },
  mixed: { emoji: "🤔", color: "text-yellow-500" },
};

export default function VoiceThanks() {
  const { profile } = useOutletContext<{ profile: any }>();
  const [loops, setLoops] = useState<FeedbackLoop[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  // New feedback form
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [newFeedback, setNewFeedback] = useState("");

  useEffect(() => {
    if (profile?.id) fetchLoops();
  }, [profile?.id]);

  const fetchLoops = async () => {
    const { data, error } = await supabase
      .from("guest_feedback_loops")
      .select("*")
      .eq("business_id", profile.id)
      .order("created_at", { ascending: false });

    if (!error) setLoops(data || []);
    setLoading(false);
  };

  const processFeedback = async () => {
    if (!newFeedback || !newCustomerName) {
      toast.error("Please fill in guest name and feedback");
      return;
    }

    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-voice-thanks", {
        body: {
          feedbackText: newFeedback,
          customerName: newCustomerName,
          businessName: profile.business_name,
          businessType: profile.business_type,
        },
      });

      if (error) throw error;

      // Save to DB
      const { error: insertErr } = await supabase.from("guest_feedback_loops").insert({
        business_id: profile.id,
        customer_name: newCustomerName,
        customer_email: newCustomerEmail || null,
        feedback_text: newFeedback,
        sentiment: data.sentiment || "positive",
        sentiment_score: data.sentiment_score || 0.8,
        thank_you_message: data.thank_you_message,
        status: "processed",
      });

      if (insertErr) throw insertErr;

      toast.success("Feedback processed & thank-you generated!");
      setNewCustomerName("");
      setNewCustomerEmail("");
      setNewFeedback("");
      setShowAdd(false);
      fetchLoops();
    } catch (err: any) {
      toast.error(err.message || "Failed to process feedback");
    } finally {
      setGenerating(false);
    }
  };

  const sendReply = async (loopId: string) => {
    if (!replyText.trim()) return;

    try {
      await supabase.from("guest_feedback_loops").update({
        partner_reply: replyText,
        status: "replied",
      }).eq("id", loopId);

      toast.success("Reply sent!");
      setReplyingTo(null);
      setReplyText("");
      fetchLoops();
    } catch (err: any) {
      toast.error("Failed to send reply");
    }
  };

  const inviteCoCreation = async (loopId: string) => {
    try {
      await supabase.from("guest_feedback_loops").update({
        co_creation_invited: true,
        co_creation_status: "invited",
      }).eq("id", loopId);

      toast.success("Co-creation invite sent!");
      fetchLoops();
    } catch (err: any) {
      toast.error("Failed to send invite");
    }
  };

  const stats = {
    total: loops.length,
    positive: loops.filter((l) => l.sentiment === "positive" || l.sentiment === "very_positive").length,
    replied: loops.filter((l) => l.partner_reply).length,
    coCreated: loops.filter((l) => l.co_creation_invited).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-primary" />
            Voice Thank-You Loop
          </h1>
          <p className="text-muted-foreground mt-1">
            Transform guest praise into warm connections and co-creation
          </p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)} className="gap-2">
          <Plus className="w-4 h-4" /> Add Feedback
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Star className="w-5 h-5 mx-auto mb-1 text-secondary" />
            <p className="text-2xl font-bold">{stats.total}</p>
            <p className="text-xs text-muted-foreground">Total Feedback</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Heart className="w-5 h-5 mx-auto mb-1 text-pink-500" />
            <p className="text-2xl font-bold">{stats.positive}</p>
            <p className="text-xs text-muted-foreground">Positive</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Send className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold">{stats.replied}</p>
            <p className="text-xs text-muted-foreground">Replied</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Video className="w-5 h-5 mx-auto mb-1 text-accent" />
            <p className="text-2xl font-bold">{stats.coCreated}</p>
            <p className="text-xs text-muted-foreground">Co-Creates</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Feedback Form */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-secondary" />
                  Process Guest Feedback
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Paste guest feedback from the companion AI. We'll analyze sentiment and generate a warm thank-you.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs">Guest Name</Label>
                    <Input value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} placeholder="Guest name" className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs">Email (optional)</Label>
                    <Input value={newCustomerEmail} onChange={(e) => setNewCustomerEmail(e.target.value)} placeholder="guest@email.com" className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Guest Feedback</Label>
                  <Textarea
                    value={newFeedback}
                    onChange={(e) => setNewFeedback(e.target.value)}
                    placeholder='e.g. "This place healed me. The silence, the ocean, the kindness of the staff..."'
                    className="mt-1 min-h-[100px]"
                  />
                </div>
                <div className="flex gap-3">
                  <Button onClick={processFeedback} disabled={generating} className="gap-2">
                    {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Generate Thank-You
                  </Button>
                  <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback Loops */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : loops.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <MessageCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Feedback Loops Yet</h3>
            <p className="text-muted-foreground mb-4">
              Add guest feedback to start the thank-you loop
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {loops.map((loop) => {
            const sentimentInfo = SENTIMENT_MAP[loop.sentiment] || SENTIMENT_MAP.neutral;
            return (
              <motion.div key={loop.id} layout>
                <Card>
                  <CardContent className="p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                          {sentimentInfo.emoji}
                        </div>
                        <div>
                          <p className="font-semibold">{loop.customer_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(loop.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">{loop.sentiment}</Badge>
                        <Badge variant={loop.status === "replied" ? "default" : "outline"} className="capitalize">
                          {loop.status === "replied" ? <><CheckCircle className="w-3 h-3 mr-1" /> Replied</> : <><Clock className="w-3 h-3 mr-1" /> {loop.status}</>}
                        </Badge>
                      </div>
                    </div>

                    {/* Guest Feedback */}
                    <div className="p-3 rounded-lg bg-muted/50 mb-3">
                      <p className="text-xs text-muted-foreground mb-1">Guest said:</p>
                      <p className="text-sm italic">"{loop.feedback_text}"</p>
                    </div>

                    {/* AI Thank-You */}
                    {loop.thank_you_message && (
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 mb-3">
                        <p className="text-xs text-muted-foreground mb-1">
                          <Sparkles className="w-3 h-3 inline mr-1" />
                          AI Thank-You:
                        </p>
                        <p className="text-sm">"{loop.thank_you_message}"</p>
                      </div>
                    )}

                    {/* Partner Reply */}
                    {loop.partner_reply && (
                      <div className="p-3 rounded-lg bg-secondary/5 border border-secondary/10 mb-3">
                        <p className="text-xs text-muted-foreground mb-1">Your Reply:</p>
                        <p className="text-sm">{loop.partner_reply}</p>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-3">
                      {!loop.partner_reply && (
                        <>
                          {replyingTo === loop.id ? (
                            <div className="flex-1 flex gap-2">
                              <Input
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Type your personal reply..."
                                className="flex-1"
                              />
                              <Button size="sm" onClick={() => sendReply(loop.id)} className="gap-1">
                                <Send className="w-3 h-3" /> Send
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setReplyingTo(null)}>
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => setReplyingTo(loop.id)} className="gap-1">
                              <MessageCircle className="w-3 h-3" /> Reply
                            </Button>
                          )}
                        </>
                      )}

                      {!loop.co_creation_invited && (
                        <Button size="sm" variant="outline" onClick={() => inviteCoCreation(loop.id)} className="gap-1">
                          <Video className="w-3 h-3" /> Invite Co-Create
                        </Button>
                      )}
                      {loop.co_creation_invited && (
                        <Badge variant="secondary" className="gap-1">
                          <Video className="w-3 h-3" /> Co-Create Invited
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
