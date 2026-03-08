import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Video, VideoOff, Mic, MicOff, PhoneOff, Phone,
  Maximize2, Minimize2, Loader2, User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVideoCall } from "@/hooks/useVideoCall";
import { supabase } from "@/integrations/supabase/client";

interface VideoCallOverlayProps {
  sessionId: string;
  userId: string;
  isCaller: boolean;
  calleeName: string;
  onClose: () => void;
}

export default function VideoCallOverlay({
  sessionId, userId, isCaller, calleeName, onClose,
}: VideoCallOverlayProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [minimized, setMinimized] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    localStream, remoteStream, callState,
    audioEnabled, videoEnabled,
    startCall, hangUp, toggleAudio, toggleVideo,
  } = useVideoCall({ sessionId, userId, isCaller });

  // Auto-start if caller
  useEffect(() => {
    if (isCaller) startCall();
  }, [isCaller]);

  // Attach streams to video elements
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Duration timer
  useEffect(() => {
    if (callState === "connected") {
      timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [callState]);

  const handleHangUp = async () => {
    await hangUp();
    onClose();
  };

  const formatDuration = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  if (minimized) {
    return (
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="fixed bottom-24 right-4 z-[100] w-32 h-44 rounded-2xl overflow-hidden shadow-2xl border-2 border-emerald-500 cursor-pointer"
        onClick={() => setMinimized(false)}
      >
        {remoteStream ? (
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
          </div>
        )}
        <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] text-center py-1">
          {formatDuration(callDuration)}
        </div>
        <div className="absolute top-1 right-1">
          <Maximize2 className="w-3 h-3 text-white" />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black flex flex-col"
    >
      {/* Remote Video (full screen) */}
      <div className="flex-1 relative">
        {remoteStream ? (
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-4">
            <div className="w-24 h-24 rounded-full bg-muted/20 flex items-center justify-center">
              <User className="w-12 h-12 text-muted-foreground" />
            </div>
            <p className="text-white text-lg font-semibold">{calleeName}</p>
            <p className="text-white/60 text-sm">
              {callState === "connecting" ? "Connecting..." :
               callState === "idle" ? "Starting call..." :
               callState === "ended" ? "Call ended" : ""}
            </p>
            {callState === "connecting" && (
              <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Phone className="w-8 h-8 text-emerald-500" />
              </motion.div>
            )}
          </div>
        )}

        {/* Top bar */}
        <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent">
          <div>
            <p className="text-white font-bold text-sm">{calleeName}</p>
            {callState === "connected" && (
              <p className="text-emerald-400 text-xs flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {formatDuration(callDuration)}
              </p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={() => setMinimized(true)}
            className="text-white hover:bg-white/10">
            <Minimize2 className="w-5 h-5" />
          </Button>
        </div>

        {/* Local video PIP */}
        {localStream && (
          <motion.div
            drag dragConstraints={{ top: 0, left: 0, right: 200, bottom: 400 }}
            className="absolute top-16 right-4 w-28 h-40 rounded-2xl overflow-hidden shadow-xl border-2 border-white/20"
          >
            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover mirror" />
            {!videoEnabled && (
              <div className="absolute inset-0 bg-muted flex items-center justify-center">
                <VideoOff className="w-6 h-6 text-muted-foreground" />
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-gradient-to-t from-black via-black/80 to-transparent px-6 pb-10 pt-6">
        <div className="flex items-center justify-center gap-5">
          <motion.div whileTap={{ scale: 0.9 }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleAudio}
              className={`w-14 h-14 rounded-full ${
                audioEnabled ? "bg-white/10 text-white hover:bg-white/20" : "bg-red-500/80 text-white hover:bg-red-600"
              }`}
            >
              {audioEnabled ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
            </Button>
          </motion.div>

          <motion.div whileTap={{ scale: 0.9 }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleVideo}
              className={`w-14 h-14 rounded-full ${
                videoEnabled ? "bg-white/10 text-white hover:bg-white/20" : "bg-red-500/80 text-white hover:bg-red-600"
              }`}
            >
              {videoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
            </Button>
          </motion.div>

          <motion.div whileTap={{ scale: 0.9 }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleHangUp}
              className="w-16 h-16 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/30"
            >
              <PhoneOff className="w-7 h-7" />
            </Button>
          </motion.div>
        </div>
      </div>

      <style>{`
        .mirror { transform: scaleX(-1); }
      `}</style>
    </motion.div>
  );
}
