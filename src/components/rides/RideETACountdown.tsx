import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Clock, Zap } from "lucide-react";

interface RideETACountdownProps {
  etaMinutes: number;
  status: string;
}

const RideETACountdown = ({ etaMinutes, status }: RideETACountdownProps) => {
  const [secondsLeft, setSecondsLeft] = useState(etaMinutes * 60);

  useEffect(() => {
    setSecondsLeft(etaMinutes * 60);
  }, [etaMinutes]);

  useEffect(() => {
    if (secondsLeft <= 0 || status === "completed") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsLeft, status]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const progress = 1 - secondsLeft / (etaMinutes * 60);

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="relative flex flex-col items-center"
    >
      {/* Circular progress */}
      <div className="relative w-20 h-20">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="34" fill="none" stroke="hsl(var(--muted))" strokeWidth="4" opacity="0.3" />
          <motion.circle
            cx="40" cy="40" r="34"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 34}
            initial={{ strokeDashoffset: 2 * Math.PI * 34 }}
            animate={{ strokeDashoffset: 2 * Math.PI * 34 * (1 - progress) }}
            transition={{ duration: 0.5 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={secondsLeft}
            initial={{ y: -5, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-lg font-bold tabular-nums text-foreground"
          >
            {mins}:{secs.toString().padStart(2, "0")}
          </motion.span>
          <span className="text-[8px] text-muted-foreground flex items-center gap-0.5">
            <Clock className="w-2.5 h-2.5" /> ETA
          </span>
        </div>
      </div>
      {mins <= 2 && mins > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-1 flex items-center gap-1 text-[10px] text-primary font-medium"
        >
          <Zap className="w-3 h-3" /> Almost there!
        </motion.div>
      )}
    </motion.div>
  );
};

export default RideETACountdown;
