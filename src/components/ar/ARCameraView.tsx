import { useRef, useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, CameraOff, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ARCameraViewProps {
  children?: React.ReactNode;
  onCameraReady?: () => void;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const ARCameraView = ({ children, onCameraReady, fullscreen, onToggleFullscreen }: ARCameraViewProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setCameraActive(true);
        setCameraError(null);
        onCameraReady?.();
      }
    } catch {
      setCameraError("Camera access denied. Using simulated view.");
      setCameraActive(false);
    }
  }, [onCameraReady]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  return (
    <div className={cn(
      "relative overflow-hidden bg-black rounded-2xl",
      fullscreen ? "fixed inset-0 z-50 rounded-none" : "w-full aspect-video"
    )}>
      {/* Camera feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={cn(
          "absolute inset-0 w-full h-full object-cover",
          !cameraActive && "hidden"
        )}
      />

      {/* Simulated scenic background when no camera */}
      {!cameraActive && (
        <div className="absolute inset-0 bg-gradient-to-br from-sky-900 via-blue-800 to-indigo-900">
          {/* Simulated landscape */}
          <div className="absolute bottom-0 left-0 right-0 h-2/5 bg-gradient-to-t from-emerald-900/80 via-emerald-800/40 to-transparent" />
          <div className="absolute top-[15%] left-[10%] w-32 h-20 bg-white/5 rounded-full blur-xl" />
          <div className="absolute top-[20%] right-[15%] w-24 h-16 bg-white/5 rounded-full blur-xl" />
          {/* Subtle grid overlay */}
          <div className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: "linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)",
              backgroundSize: "60px 60px",
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-white/30 text-sm font-medium">Simulated AR View</p>
          </div>
        </div>
      )}

      {/* AR scan lines effect */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <motion.div
          className="absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent"
          animate={{ top: ["0%", "100%", "0%"] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
      </motion.div>

      {/* Camera controls */}
      <div className="absolute top-3 right-3 flex gap-2 z-10">
        <Button
          size="icon"
          variant="ghost"
          className="bg-black/40 text-white hover:bg-black/60 backdrop-blur-sm h-9 w-9"
          onClick={cameraActive ? stopCamera : startCamera}
        >
          {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
        </Button>
        {onToggleFullscreen && (
          <Button
            size="icon"
            variant="ghost"
            className="bg-black/40 text-white hover:bg-black/60 backdrop-blur-sm h-9 w-9"
            onClick={onToggleFullscreen}
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        )}
      </div>

      {/* Error banner */}
      <AnimatePresence>
        {cameraError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-3 left-3 right-16 bg-black/60 backdrop-blur-sm text-white/80 text-xs px-3 py-2 rounded-lg"
          >
            {cameraError}
          </motion.div>
        )}
      </AnimatePresence>

      {/* AR overlay content */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="relative w-full h-full pointer-events-auto">
          {children}
        </div>
      </div>
    </div>
  );
};
