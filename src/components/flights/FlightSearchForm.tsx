import { useState } from "react";
import { motion } from "framer-motion";
import { Search, Loader2, Users, ArrowRightLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface FlightSearchFormProps {
  onSearch: (params: {
    origin: string;
    destination: string;
    date: string;
    passengers: number;
    cabinClass: string;
    budget: string;
    sortBy: string;
  }) => void;
  loading: boolean;
}

export default function FlightSearchForm({ onSearch, loading }: FlightSearchFormProps) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [passengers, setPassengers] = useState(1);
  const [cabinClass, setCabinClass] = useState("any");
  const [budget, setBudget] = useState("any");
  const [sortBy, setSortBy] = useState("best_value");

  const swapCities = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handleSubmit = () => {
    onSearch({ origin, destination, date, passengers, cabinClass, budget, sortBy });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.4 }}
    >
      <Card className="mb-8 overflow-hidden border-border/50 shadow-lg">
        <CardContent className="p-6">
          {/* Row 1: Origin / Destination / Date */}
          <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr_1fr] items-end mb-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">From</label>
              <Input value={origin} onChange={e => setOrigin(e.target.value)} placeholder="New York" className="rounded-xl h-11" />
            </div>

            <motion.button
              whileHover={{ rotate: 180, scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 300 }}
              onClick={swapCities}
              className="h-11 w-11 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-colors self-end"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </motion.button>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">To</label>
              <Input value={destination} onChange={e => setDestination(e.target.value)} placeholder="Tokyo" className="rounded-xl h-11" />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Date</label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="rounded-xl h-11" />
            </div>
          </div>

          {/* Row 2: Filters */}
          <div className="grid gap-4 md:grid-cols-5 items-end">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Passengers</label>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                <Select value={String(passengers)} onValueChange={v => setPassengers(Number(v))}>
                  <SelectTrigger className="rounded-xl h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6].map(n => <SelectItem key={n} value={String(n)}>{n} {n === 1 ? "passenger" : "passengers"}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Cabin</label>
              <Select value={cabinClass} onValueChange={setCabinClass}>
                <SelectTrigger className="rounded-xl h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any Class</SelectItem>
                  <SelectItem value="economy">Economy</SelectItem>
                  <SelectItem value="premium_economy">Premium Economy</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                  <SelectItem value="first">First Class</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Budget</label>
              <Select value={budget} onValueChange={setBudget}>
                <SelectTrigger className="rounded-xl h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any Budget</SelectItem>
                  <SelectItem value="budget">Budget (&lt;$300)</SelectItem>
                  <SelectItem value="mid">Mid ($300–$800)</SelectItem>
                  <SelectItem value="premium">Premium ($800+)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Sort By</label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="rounded-xl h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="best_value">Best Value</SelectItem>
                  <SelectItem value="cheapest">Cheapest First</SelectItem>
                  <SelectItem value="fastest">Fastest First</SelectItem>
                  <SelectItem value="eco">Lowest CO₂</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleSubmit} disabled={loading} className="w-full h-11 rounded-xl gap-2 relative overflow-hidden group">
              <motion.span
                className="absolute inset-0 bg-primary-foreground/10"
                initial={false}
                whileHover={{ scale: 2, opacity: 0 }}
                transition={{ duration: 0.5 }}
              />
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Search
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
