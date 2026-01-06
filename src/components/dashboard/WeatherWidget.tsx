import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CloudSun, 
  Cloud, 
  CloudRain, 
  Snowflake, 
  Sun, 
  Wind,
  Thermometer,
  Droplets,
  ChevronDown,
  ChevronUp,
  MapPin,
  RefreshCw,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface WeatherData {
  region: string;
  country: string;
  temp: number;
  condition: "sunny" | "cloudy" | "partly-cloudy" | "rainy" | "snowy" | "windy";
  humidity: number;
  wind: number;
  gradient: string;
  description?: string;
}

const fallbackWeatherData: WeatherData[] = [
  { 
    region: "Paris", 
    country: "France", 
    temp: 18, 
    condition: "partly-cloudy", 
    humidity: 65, 
    wind: 12,
    gradient: "from-blue-400 via-blue-500 to-indigo-600"
  },
  { 
    region: "Tokyo", 
    country: "Japan", 
    temp: 24, 
    condition: "sunny", 
    humidity: 55, 
    wind: 8,
    gradient: "from-orange-400 via-amber-500 to-yellow-500"
  },
  { 
    region: "New York", 
    country: "USA", 
    temp: 15, 
    condition: "cloudy", 
    humidity: 70, 
    wind: 18,
    gradient: "from-slate-400 via-slate-500 to-slate-600"
  },
  { 
    region: "Dubai", 
    country: "UAE", 
    temp: 35, 
    condition: "sunny", 
    humidity: 30, 
    wind: 15,
    gradient: "from-amber-400 via-orange-500 to-red-500"
  },
  { 
    region: "London", 
    country: "UK", 
    temp: 12, 
    condition: "rainy", 
    humidity: 85, 
    wind: 22,
    gradient: "from-cyan-500 via-blue-600 to-indigo-700"
  },
  { 
    region: "Sydney", 
    country: "Australia", 
    temp: 22, 
    condition: "sunny", 
    humidity: 50, 
    wind: 10,
    gradient: "from-sky-400 via-cyan-500 to-teal-500"
  },
];

const WeatherIcon = ({ condition, className }: { condition: WeatherData["condition"]; className?: string }) => {
  const iconProps = { className: cn("w-5 h-5", className) };
  
  switch (condition) {
    case "sunny":
      return <Sun {...iconProps} className={cn(iconProps.className, "text-yellow-400")} />;
    case "cloudy":
      return <Cloud {...iconProps} className={cn(iconProps.className, "text-slate-400")} />;
    case "partly-cloudy":
      return <CloudSun {...iconProps} className={cn(iconProps.className, "text-amber-400")} />;
    case "rainy":
      return <CloudRain {...iconProps} className={cn(iconProps.className, "text-blue-400")} />;
    case "snowy":
      return <Snowflake {...iconProps} className={cn(iconProps.className, "text-cyan-300")} />;
    case "windy":
      return <Wind {...iconProps} className={cn(iconProps.className, "text-teal-400")} />;
    default:
      return <Sun {...iconProps} />;
  }
};

const getLargeWeatherIcon = (condition: WeatherData["condition"]) => {
  const className = "w-12 h-12 drop-shadow-lg";
  
  switch (condition) {
    case "sunny":
      return <Sun className={cn(className, "text-yellow-300 animate-pulse")} />;
    case "cloudy":
      return <Cloud className={cn(className, "text-white/80")} />;
    case "partly-cloudy":
      return <CloudSun className={cn(className, "text-amber-200")} />;
    case "rainy":
      return <CloudRain className={cn(className, "text-blue-200")} />;
    case "snowy":
      return <Snowflake className={cn(className, "text-cyan-200 animate-spin")} style={{ animationDuration: "3s" }} />;
    case "windy":
      return <Wind className={cn(className, "text-teal-200")} />;
    default:
      return <Sun className={className} />;
  }
};

interface WeatherWidgetProps {
  collapsed: boolean;
}

export const WeatherWidget = ({ collapsed }: WeatherWidgetProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<WeatherData | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData[]>(fallbackWeatherData);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchWeatherData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('get-weather');
      
      if (error) {
        console.error('Error fetching weather:', error);
        toast.error("Failed to fetch weather data");
        return;
      }
      
      if (data?.weatherData && data.weatherData.length > 0) {
        setWeatherData(data.weatherData);
        setLastUpdated(new Date());
        toast.success("Weather updated!");
      }
    } catch (error) {
      console.error('Error fetching weather:', error);
      toast.error("Failed to fetch weather data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch weather data when widget is expanded for the first time
    if (isExpanded && !lastUpdated) {
      fetchWeatherData();
    }
  }, [isExpanded, lastUpdated]);

  if (collapsed) {
    return (
      <div className="px-3 py-2">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30 hover:scale-110 transition-transform"
        >
          <CloudSun className="w-4 h-4 text-white" />
        </button>
      </div>
    );
  }

  return (
    <div className="px-3 py-2">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-gradient-to-r from-sky-500/10 via-blue-500/10 to-indigo-500/10 hover:from-sky-500/20 hover:via-blue-500/20 hover:to-indigo-500/20 transition-all duration-300 group border border-sky-500/20"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-110 transition-transform">
            <CloudSun className="w-4 h-4 text-white" />
          </div>
          <div className="text-left">
            <span className="text-sm font-medium text-foreground block">Weather in Regions</span>
            {lastUpdated && (
              <span className="text-[10px] text-muted-foreground">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="pt-3 space-y-2">
              {/* Refresh Button */}
              <button
                onClick={fetchWeatherData}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-sm font-medium text-primary disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {loading ? "Updating..." : "Refresh Weather"}
              </button>

              {/* Selected Region Card */}
              <AnimatePresence mode="wait">
                {selectedRegion && (
                  <motion.div
                    key={selectedRegion.region}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "relative rounded-2xl p-4 overflow-hidden",
                      `bg-gradient-to-br ${selectedRegion.gradient}`
                    )}
                  >
                    {/* Background decoration */}
                    <div className="absolute inset-0 opacity-20">
                      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/30 blur-2xl" />
                      <div className="absolute -left-4 -bottom-4 w-20 h-20 rounded-full bg-white/20 blur-xl" />
                    </div>

                    <div className="relative z-10">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 text-white/80 text-xs mb-1">
                            <MapPin className="w-3 h-3" />
                            <span>{selectedRegion.country}</span>
                          </div>
                          <h4 className="text-white font-bold text-lg">{selectedRegion.region}</h4>
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="text-4xl font-bold text-white">{selectedRegion.temp}</span>
                            <span className="text-white/80 text-lg">°C</span>
                          </div>
                          {selectedRegion.description && (
                            <p className="text-white/70 text-xs mt-1 capitalize">{selectedRegion.description}</p>
                          )}
                        </div>
                        {getLargeWeatherIcon(selectedRegion.condition)}
                      </div>

                      <div className="flex items-center gap-4 mt-4 pt-3 border-t border-white/20">
                        <div className="flex items-center gap-1.5">
                          <Droplets className="w-4 h-4 text-white/70" />
                          <span className="text-white/90 text-xs">{selectedRegion.humidity}%</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Wind className="w-4 h-4 text-white/70" />
                          <span className="text-white/90 text-xs">{selectedRegion.wind} km/h</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Thermometer className="w-4 h-4 text-white/70" />
                          <span className="text-white/90 text-xs capitalize">
                            {selectedRegion.condition.replace("-", " ")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Region List */}
              <div className="space-y-1 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
                {weatherData.map((weather, index) => (
                  <motion.button
                    key={weather.region}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => setSelectedRegion(
                      selectedRegion?.region === weather.region ? null : weather
                    )}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200",
                      selectedRegion?.region === weather.region
                        ? "bg-primary/10 border border-primary/20"
                        : "hover:bg-muted/60"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <WeatherIcon condition={weather.condition} />
                      <div className="text-left">
                        <p className="text-sm font-medium text-foreground">{weather.region}</p>
                        <p className="text-xs text-muted-foreground">{weather.country}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold text-foreground">{weather.temp}°</span>
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Live indicator */}
              <div className="px-3 py-2 rounded-lg bg-muted/50 border border-border/50 flex items-center justify-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <p className="text-[10px] text-muted-foreground">
                  Live weather from OpenWeatherMap
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
