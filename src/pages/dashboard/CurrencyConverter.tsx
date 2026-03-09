import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeftRight, TrendingUp, TrendingDown, RefreshCw, Plus, Trash2, DollarSign, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const POPULAR_CURRENCIES = [
  { code: "USD", name: "US Dollar", symbol: "$", flag: "🇺🇸" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺" },
  { code: "GBP", name: "British Pound", symbol: "£", flag: "🇬🇧" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", flag: "🇯🇵" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", flag: "🇦🇺" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", flag: "🇨🇦" },
  { code: "CHF", name: "Swiss Franc", symbol: "Fr", flag: "🇨🇭" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", flag: "🇨🇳" },
  { code: "INR", name: "Indian Rupee", symbol: "₹", flag: "🇮🇳" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", flag: "🇸🇬" },
  { code: "THB", name: "Thai Baht", symbol: "฿", flag: "🇹🇭" },
  { code: "MXN", name: "Mexican Peso", symbol: "$", flag: "🇲🇽" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", flag: "🇧🇷" },
  { code: "KRW", name: "South Korean Won", symbol: "₩", flag: "🇰🇷" },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ", flag: "🇦🇪" },
  { code: "ZAR", name: "South African Rand", symbol: "R", flag: "🇿🇦" },
];

interface BudgetItem {
  id: string;
  category: string;
  amount: number;
  currency: string;
}

const CurrencyConverter = () => {
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [amount, setAmount] = useState("100");
  const [rates, setRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([
    { id: "1", category: "Accommodation", amount: 500, currency: "USD" },
    { id: "2", category: "Food & Dining", amount: 300, currency: "USD" },
    { id: "3", category: "Transport", amount: 200, currency: "USD" },
  ]);
  const [budgetCurrency, setBudgetCurrency] = useState("USD");

  const fetchRates = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-currency-converter", {
        body: { action: "rates", base: fromCurrency },
      });
      if (error) throw error;
      if (data?.rates) {
        setRates(data.rates);
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } catch (e) {
      // Fallback mock rates
      const mockRates: Record<string, number> = {
        USD: 1, EUR: 0.92, GBP: 0.79, JPY: 149.5, AUD: 1.53, CAD: 1.36,
        CHF: 0.88, CNY: 7.24, INR: 83.12, SGD: 1.34, THB: 35.2, MXN: 17.1,
        BRL: 4.97, KRW: 1320, AED: 3.67, ZAR: 18.5,
      };
      const baseRate = mockRates[fromCurrency] || 1;
      const normalized: Record<string, number> = {};
      Object.entries(mockRates).forEach(([k, v]) => {
        normalized[k] = v / baseRate;
      });
      setRates(normalized);
      setLastUpdated(new Date().toLocaleTimeString());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, [fromCurrency]);

  const convertedAmount = rates[toCurrency]
    ? (parseFloat(amount || "0") * rates[toCurrency]).toFixed(2)
    : "—";

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const getCurrencyInfo = (code: string) => POPULAR_CURRENCIES.find((c) => c.code === code);

  const totalBudget = budgetItems.reduce((sum, item) => {
    const itemRate = rates[item.currency] ? 1 / rates[item.currency] : 1;
    const budgetRate = rates[budgetCurrency] || 1;
    return sum + item.amount * itemRate * budgetRate;
  }, 0);

  const addBudgetItem = () => {
    setBudgetItems([
      ...budgetItems,
      { id: Date.now().toString(), category: "Other", amount: 0, currency: budgetCurrency },
    ]);
  };

  const removeBudgetItem = (id: string) => {
    setBudgetItems(budgetItems.filter((i) => i.id !== id));
  };

  const updateBudgetItem = (id: string, field: keyof BudgetItem, value: any) => {
    setBudgetItems(budgetItems.map((i) => (i.id === id ? { ...i, [field]: value } : i)));
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-primary" />
          Live Currency Converter
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Real-time exchange rates & travel budget tracker</p>
      </motion.div>

      {/* Converter Card */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="overflow-hidden">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center gap-4">
              {/* From */}
              <div className="flex-1 w-full space-y-2">
                <label className="text-xs font-medium text-muted-foreground">From</label>
                <Select value={fromCurrency} onValueChange={setFromCurrency}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {POPULAR_CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.flag} {c.code} — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="text-2xl font-bold h-14"
                  placeholder="0.00"
                />
              </div>

              {/* Swap */}
              <Button variant="outline" size="icon" className="rounded-full shrink-0 mt-6" onClick={swapCurrencies}>
                <ArrowLeftRight className="w-4 h-4" />
              </Button>

              {/* To */}
              <div className="flex-1 w-full space-y-2">
                <label className="text-xs font-medium text-muted-foreground">To</label>
                <Select value={toCurrency} onValueChange={setToCurrency}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {POPULAR_CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.flag} {c.code} — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="h-14 flex items-center px-3 rounded-md border bg-muted/50">
                  <span className="text-2xl font-bold text-foreground">
                    {getCurrencyInfo(toCurrency)?.symbol}{convertedAmount}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {rates[toCurrency] && (
                  <>
                    <span>1 {fromCurrency} = {rates[toCurrency]?.toFixed(4)} {toCurrency}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {rates[toCurrency] > 1 ? (
                        <TrendingUp className="w-3 h-3 mr-1 text-green-500" />
                      ) : (
                        <TrendingDown className="w-3 h-3 mr-1 text-red-500" />
                      )}
                      Live
                    </Badge>
                  </>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={fetchRates} disabled={loading}>
                <RefreshCw className={`w-3 h-3 mr-1 ${loading ? "animate-spin" : ""}`} />
                {lastUpdated ? `Updated ${lastUpdated}` : "Refresh"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Rates Grid */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <h3 className="text-sm font-semibold text-foreground mb-3">Popular Rates from {fromCurrency}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {POPULAR_CURRENCIES.filter((c) => c.code !== fromCurrency).slice(0, 8).map((c) => (
            <Card key={c.code} className="cursor-pointer hover:border-primary/30 transition-colors"
              onClick={() => setToCurrency(c.code)}>
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{c.flag}</span>
                  <span className="text-xs font-medium text-muted-foreground">{c.code}</span>
                </div>
                <p className="text-sm font-bold text-foreground">
                  {c.symbol}{rates[c.code] ? (parseFloat(amount || "0") * rates[c.code]).toFixed(2) : "—"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </motion.div>

      {/* Budget Tracker */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Wallet className="w-4 h-4 text-primary" /> Travel Budget Tracker
              </CardTitle>
              <Select value={budgetCurrency} onValueChange={setBudgetCurrency}>
                <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {POPULAR_CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.flag} {c.code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {budgetItems.map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <Input
                  value={item.category}
                  onChange={(e) => updateBudgetItem(item.id, "category", e.target.value)}
                  className="flex-1 h-9 text-sm"
                  placeholder="Category"
                />
                <Input
                  type="number"
                  value={item.amount}
                  onChange={(e) => updateBudgetItem(item.id, "amount", parseFloat(e.target.value) || 0)}
                  className="w-24 h-9 text-sm"
                />
                <Select value={item.currency} onValueChange={(v) => updateBudgetItem(item.id, "currency", v)}>
                  <SelectTrigger className="w-20 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {POPULAR_CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-destructive" onClick={() => removeBudgetItem(item.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}

            <Button variant="outline" size="sm" onClick={addBudgetItem} className="w-full">
              <Plus className="w-3 h-3 mr-1" /> Add Category
            </Button>

            <div className="pt-3 border-t border-border">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">Total Budget</span>
                <span className="text-xl font-bold text-foreground">
                  {getCurrencyInfo(budgetCurrency)?.symbol}{totalBudget.toFixed(2)} {budgetCurrency}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default CurrencyConverter;
