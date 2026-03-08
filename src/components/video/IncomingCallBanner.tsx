import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, PhoneOff, Video, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import VideoCallOverlay from "./VideoCallOverlay";

interface IncomingCallBannerProps {
  userId: string;
}

export default function IncomingCallBanner({ userId }: IncomingCallBannerProps) {
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [callerName, setCallerName] = useState("Unknown");

  useEffect(() => {
    if (!userId) return;

    const channel = supabase.channel(`incoming-calls-${userId}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "video_call_sessions",
        filter: `callee_id=eq.${userId}`,
      }, async (payload) => {
        const session = payload.new as any;
        if (session.status === "ringing") {
          // Try to get caller name
          const { data: profile } = await supabase.from("profiles")
            .select("full_name").eq("user_id", session.caller_id).single();
          setCallerName(profile?.full_name || "Someone");
          setIncomingCall(session);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  const acceptCall = async () => {
    if (!incomingCall) return;
    await supabase.from("video_call_sessions").update({
      status: "connected", started_at: new Date().toISOString(),
    }).eq("id", incomingCall.id);
    setActiveSession(incomingCall.id);
    setIncomingCall(null);
  };

  const declineCall = async () => {
    if (!incomingCall) return;
    await supabase.from("video_call_sessions").update({
      status: "declined", ended_at: new Date().toISOString(),
    }).eq("id", incomingCall.id);
    setIncomingCall(null);
  };

  return (
    <>
      {/* Incoming call banner */}
      <AnimatePresence>
        {incomingCall && !activeSession && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-0 inset-x-0 z-[110] p-4"
          >
            <div className="max-w-md mx-auto bg-card border-2 border-emerald-500 rounded-3xl p-5 shadow-2xl shadow-emerald-500/20">
              <div className="flex items-center gap-4 mb-4">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center"
                >
                  <Video className="w-7 h-7 text-emerald-500" />
                </motion.div>
                <div>
                  <p className="font-bold text-lg">{callerName}</p>
                  <p className="text-sm text-muted-foreground">Incoming video call...</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={declineCall}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-2xl h-12"
                >
                  <PhoneOff className="w-5 h-5 mr-2" /> Decline
                </Button>
                <Button
                  onClick={acceptCall}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl h-12"
                >
                  <Phone className="w-5 h-5 mr-2" /> Accept
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active call overlay */}
      <AnimatePresence>
        {activeSession && (
          <VideoCallOverlay
            sessionId={activeSession}
            userId={userId}
            isCaller={false}
            calleeName={callerName}
            onClose={() => setActiveSession(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
