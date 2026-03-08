import { motion } from "framer-motion";
import { Cloud, Droplets, Thermometer } from "lucide-react";

export const WeatherInline = ({ weather }: { weather: any }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-xl border border-border/60 bg-gradient-to-r from-blue-500/5 to-cyan-500/5 p-3 flex items-center gap-3"
    >
      <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
        <Thermometer className="w-5 h-5 text-blue-500" />
      </div>
      <div className="flex-1">
        <h4 className="font-semibold text-xs text-foreground">{weather.city}</h4>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-0.5">
          <span className="font-bold text-foreground text-sm">{Math.round(weather.temp)}°C</span>
          <span className="capitalize">{weather.description}</span>
          {weather.humidity && (
            <span className="flex items-center gap-0.5">
              <Droplets className="w-3 h-3" /> {weather.humidity}%
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
