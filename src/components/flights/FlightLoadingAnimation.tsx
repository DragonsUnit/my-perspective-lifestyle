import { motion } from "framer-motion";
import { Plane, Globe, Cloud } from "lucide-react";

export default function FlightLoadingAnimation() {
  return (
    <div className="flex flex-col items-center gap-6 py-20 relative">
      {/* Clouds floating */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[0, 1, 2].map(i => (
          <motion.div
            key={i}
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: ["-10%", "110%"], opacity: [0, 0.3, 0.3, 0] }}
            transition={{ repeat: Infinity, duration: 6 + i * 2, delay: i * 1.5, ease: "linear" }}
            className="absolute"
            style={{ top: `${20 + i * 25}%` }}
          >
            <Cloud className="w-16 h-16 text-muted-foreground/20" />
          </motion.div>
        ))}
      </div>

      {/* Globe with orbiting plane */}
      <div className="relative w-32 h-32">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <Globe className="w-16 h-16 text-primary/20" />
        </motion.div>

        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
          className="absolute inset-0"
        >
          <motion.div
            className="absolute -top-2 left-1/2 -translate-x-1/2"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 1 }}
          >
            <Plane className="w-6 h-6 text-primary rotate-90" />
          </motion.div>
        </motion.div>

        {/* Pulse rings */}
        {[0, 1, 2].map(i => (
          <motion.div
            key={i}
            initial={{ scale: 0.5, opacity: 0.6 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ repeat: Infinity, duration: 2, delay: i * 0.6 }}
            className="absolute inset-0 rounded-full border-2 border-primary/30"
          />
        ))}
      </div>

      <div className="text-center space-y-2">
        <motion.p
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="text-lg font-medium text-foreground"
        >
          Searching flights...
        </motion.p>
        <div className="flex gap-1 justify-center">
          {["Scanning airlines", "Comparing prices", "Finding routes"].map((text, i) => (
            <motion.span
              key={text}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: [0, 1, 1, 0], y: [10, 0, 0, -10] }}
              transition={{ repeat: Infinity, duration: 4, delay: i * 1.3, repeatDelay: 2.6 }}
              className="text-sm text-muted-foreground absolute"
            >
              {text}
            </motion.span>
          ))}
        </div>
      </div>

      {/* Skeleton preview */}
      <div className="w-full max-w-2xl space-y-3 mt-8">
        {[0, 1, 2].map(i => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
            className="h-20 rounded-xl bg-muted/50 border border-border/30"
          />
        ))}
      </div>
    </div>
  );
}
