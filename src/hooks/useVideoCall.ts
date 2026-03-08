import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

interface UseVideoCallOptions {
  sessionId: string | null;
  userId: string;
  isCaller: boolean;
}

export function useVideoCall({ sessionId, userId, isCaller }: UseVideoCallOptions) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [callState, setCallState] = useState<"idle" | "connecting" | "connected" | "ended">("idle");
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);

  const pc = useRef<RTCPeerConnection | null>(null);
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([]);
  const channelRef = useRef<any>(null);

  const cleanup = useCallback(() => {
    pc.current?.close();
    pc.current = null;
    localStream?.getTracks().forEach(t => t.stop());
    setLocalStream(null);
    setRemoteStream(null);
    setCallState("ended");
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
  }, [localStream]);

  const sendSignal = useCallback(async (type: string, data: any) => {
    if (!sessionId) return;
    await supabase.from("video_call_signals").insert({
      session_id: sessionId,
      sender_id: userId,
      signal_type: type,
      signal_data: data,
    });
  }, [sessionId, userId]);

  const createPeerConnection = useCallback((stream: MediaStream) => {
    const peerConn = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    stream.getTracks().forEach(track => peerConn.addTrack(track, stream));

    const remote = new MediaStream();
    setRemoteStream(remote);

    peerConn.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach(track => remote.addTrack(track));
      setRemoteStream(new MediaStream(remote.getTracks()));
    };

    peerConn.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal("ice-candidate", event.candidate.toJSON());
      }
    };

    peerConn.onconnectionstatechange = () => {
      if (peerConn.connectionState === "connected") setCallState("connected");
      if (["disconnected", "failed", "closed"].includes(peerConn.connectionState)) {
        cleanup();
      }
    };

    pc.current = peerConn;
    return peerConn;
  }, [sendSignal, cleanup]);

  const handleSignal = useCallback(async (signal: any) => {
    if (signal.sender_id === userId) return;

    if (signal.signal_type === "offer" && !isCaller) {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      const peerConn = createPeerConnection(stream);
      await peerConn.setRemoteDescription(new RTCSessionDescription(signal.signal_data));

      // Apply pending candidates
      for (const c of pendingCandidates.current) {
        await peerConn.addIceCandidate(new RTCIceCandidate(c));
      }
      pendingCandidates.current = [];

      const answer = await peerConn.createAnswer();
      await peerConn.setLocalDescription(answer);
      await sendSignal("answer", answer);
      setCallState("connecting");
    }

    if (signal.signal_type === "answer" && isCaller && pc.current) {
      await pc.current.setRemoteDescription(new RTCSessionDescription(signal.signal_data));
      for (const c of pendingCandidates.current) {
        await pc.current.addIceCandidate(new RTCIceCandidate(c));
      }
      pendingCandidates.current = [];
    }

    if (signal.signal_type === "ice-candidate") {
      if (pc.current?.remoteDescription) {
        await pc.current.addIceCandidate(new RTCIceCandidate(signal.signal_data));
      } else {
        pendingCandidates.current.push(signal.signal_data);
      }
    }

    if (signal.signal_type === "hangup") {
      cleanup();
    }
  }, [userId, isCaller, createPeerConnection, sendSignal, cleanup]);

  // Subscribe to signals
  useEffect(() => {
    if (!sessionId) return;

    const channel = supabase.channel(`call-signals-${sessionId}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "video_call_signals",
        filter: `session_id=eq.${sessionId}`,
      }, (payload) => {
        handleSignal(payload.new);
      })
      .subscribe();

    channelRef.current = channel;

    // Also fetch existing signals (for callee joining late)
    supabase.from("video_call_signals")
      .select("*").eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        data?.forEach(s => handleSignal(s));
      });

    return () => { supabase.removeChannel(channel); };
  }, [sessionId, handleSignal]);

  const startCall = useCallback(async () => {
    if (!sessionId) return;
    setCallState("connecting");
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    setLocalStream(stream);
    const peerConn = createPeerConnection(stream);
    const offer = await peerConn.createOffer();
    await peerConn.setLocalDescription(offer);
    await sendSignal("offer", offer);
  }, [sessionId, createPeerConnection, sendSignal]);

  const hangUp = useCallback(async () => {
    await sendSignal("hangup", {});
    if (sessionId) {
      await supabase.from("video_call_sessions").update({
        status: "ended", ended_at: new Date().toISOString(),
      }).eq("id", sessionId);
    }
    cleanup();
  }, [sendSignal, sessionId, cleanup]);

  const toggleAudio = useCallback(() => {
    localStream?.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
    setAudioEnabled(prev => !prev);
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    localStream?.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
    setVideoEnabled(prev => !prev);
  }, [localStream]);

  return {
    localStream, remoteStream, callState,
    audioEnabled, videoEnabled,
    startCall, hangUp, toggleAudio, toggleVideo, cleanup,
  };
}
