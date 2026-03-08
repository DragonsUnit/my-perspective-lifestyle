import { motion } from "framer-motion";
import { Navigation, Clock, Footprints } from "lucide-react";

interface Waypoint {
  bearing: number;
  distance: string;
  instruction: string;
  icon: string;
}

interface NavigationPath {
  waypoints: Waypoint[];
  totalDistance: string;
  estimatedTime: string;
  adaptedForMood: string;
}

interface ARNavigationOverlayProps {
  navigation: NavigationPath | null;
  visible: boolean;
}

export const ARNavigationOverlay = ({ navigation, visible }: ARNavigationOverlayProps) => {
  if (!navigation || !visible) return null;

  const currentWaypoint = navigation.waypoints[0];

  return (
    <>
      {/* Directional arrow overlay */}
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <motion.div
          className="relative"
          animate={{ y: [-5, 5, -5] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {/* Main direction arrow */}
          <motion.div
            style={{ rotate: currentWaypoint ? currentWaypoint.bearing - 180 : 0 }}
            className="w-16 h-16 flex items-center justify-center"
          >
            <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_0_15px_hsl(var(--primary)/0.6)]">
              <defs>
                <linearGradient id="arrowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="1" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.5" />
                </linearGradient>
              </defs>
              <path d="M32 4 L52 44 L32 36 L12 44 Z" fill="url(#arrowGrad)" stroke="white" strokeWidth="1.5" />
            </svg>
          </motion.div>

          {/* Distance badge */}
          {currentWaypoint && (
            <motion.div
              className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <span className="text-white text-xs font-bold">{currentWaypoint.distance}</span>
            </motion.div>
          )}
        </motion.div>
      </motion.div>

      {/* Path dots along bottom */}
      <div className="absolute bottom-24 left-0 right-0 flex justify-center gap-3">
        {navigation.waypoints.slice(0, 5).map((wp, i) => (
          <motion.div
            key={i}
            className="flex flex-col items-center gap-1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div className={`w-3 h-3 rounded-full ${i === 0 ? "bg-primary" : "bg-white/40"} shadow-lg`} />
            <span className="text-[9px] text-white/70 font-medium max-w-[60px] text-center truncate">
              {wp.icon} {wp.instruction.split(" ").slice(0, 3).join(" ")}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Bottom info bar */}
      <motion.div
        className="absolute bottom-4 left-4 right-4 bg-black/70 backdrop-blur-xl rounded-xl px-4 py-3 border border-white/10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-white">
              <Footprints className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-bold">{navigation.totalDistance}</span>
            </div>
            <div className="flex items-center gap-1.5 text-white">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-bold">{navigation.estimatedTime}</span>
            </div>
          </div>
          <Navigation className="w-4 h-4 text-primary" />
        </div>
        <p className="text-white/60 text-[10px] leading-relaxed">{navigation.adaptedForMood}</p>
        {currentWaypoint && (
          <p className="text-white text-xs mt-1 font-medium">
            {currentWaypoint.icon} {currentWaypoint.instruction}
          </p>
        )}
      </motion.div>
    </>
  );
};
