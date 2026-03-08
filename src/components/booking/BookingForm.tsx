import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format, addDays, differenceInDays } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  CalendarIcon,
  Minus,
  Plus,
  Loader2,
  Check,
  Plane,
  Sparkles,
  Shield,
  Users,
  Package,
  User,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";

interface Service {
  id: string;
  title: string;
  base_price: number;
  currency: string;
  price_per: string;
  max_capacity: number | null;
  base_occupancy: number | null;
  extra_person_charge: number | null;
  business_id: string;
}

interface BookingFormProps {
  service: Service;
  onCancel: () => void;
}

const EXTRAS = [
  { id: "airport_pickup", label: "Airport Pickup", price: 50, icon: "🚗" },
  { id: "meal_package", label: "Meal Package", price: 35, icon: "🍽️" },
  { id: "guided_tour", label: "Private Guide", price: 75, icon: "🗺️" },
  { id: "photography", label: "Photography Service", price: 100, icon: "📸" },
];

const STEP_META = [
  { icon: CalendarIcon, label: "Dates" },
  { icon: Package, label: "Extras" },
  { icon: User, label: "Confirm" },
];

export default function BookingForm({ service, onCancel }: BookingFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingComplete, setBookingComplete] = useState(false);
  const [bookingReference, setBookingReference] = useState("");

  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [specialRequests, setSpecialRequests] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  useEffect(() => {
    if (user?.email) setCustomerEmail(user.email);
  }, [user]);

  const sym = (currency: string) => {
    const s: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", AUD: "A$", JPY: "¥" };
    return s[currency] || currency;
  };

  const totalGuests = adults + children;
  const maxCapacity = service.max_capacity || 10;
  const baseOccupancy = service.base_occupancy || 1;
  const extraPersonCharge = service.extra_person_charge || 0;

  const getDuration = () => {
    if (!startDate || !endDate) return 1;
    return Math.max(1, differenceInDays(endDate, startDate));
  };

  const calculatePricing = () => {
    const duration = getDuration();
    const subtotal = service.base_price * duration;
    const extraGuests = Math.max(0, totalGuests - baseOccupancy);
    const extraGuestsCharge = extraGuests * extraPersonCharge * duration;
    const extrasTotal = selectedExtras.reduce((sum, id) => {
      const extra = EXTRAS.find((e) => e.id === id);
      return sum + (extra?.price || 0);
    }, 0);
    return { subtotal, extraGuestsCharge, extrasTotal, total: subtotal + extraGuestsCharge + extrasTotal, duration };
  };

  const pricing = calculatePricing();

  const handleExtraToggle = (extraId: string) => {
    setSelectedExtras((prev) =>
      prev.includes(extraId) ? prev.filter((id) => id !== extraId) : [...prev, extraId]
    );
  };

  const handleSubmit = async () => {
    if (!startDate || !endDate) return toast.error("Please select dates");
    if (!customerName || !customerEmail) return toast.error("Please fill in your contact information");

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase
        .from("business_bookings")
        .insert({
          service_id: service.id,
          business_id: service.business_id,
          customer_id: user?.id || null,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone || null,
          booking_date: format(startDate, "yyyy-MM-dd"),
          end_date: format(endDate, "yyyy-MM-dd"),
          guests: totalGuests,
          adults,
          children,
          subtotal: pricing.subtotal + pricing.extraGuestsCharge,
          extras_total: pricing.extrasTotal,
          discount_amount: 0,
          commission_amount: pricing.total * 0.1,
          total_amount: pricing.total,
          net_amount: pricing.total * 0.9,
          extras: selectedExtras.map((id) => {
            const extra = EXTRAS.find((e) => e.id === id);
            return { id, label: extra?.label, price: extra?.price };
          }),
          special_requests: specialRequests || null,
          status: "pending" as const,
          payment_status: "pending",
          booking_reference: "",
        })
        .select("booking_reference")
        .single();

      if (error) throw error;
      setBookingReference(data.booking_reference);
      setBookingComplete(true);
      toast.success("Booking submitted successfully!");
    } catch (error: any) {
      console.error("Booking error:", error);
      toast.error(error.message || "Failed to create booking");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Success State ── */
  if (bookingComplete) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-6"
      >
        <div className="relative mx-auto mb-6 w-20 h-20">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
            className="absolute inset-0 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center"
          >
            <Plane className="w-8 h-8 text-primary-foreground" />
          </motion.div>
          <motion.div
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="absolute inset-0 rounded-full border-2 border-primary/30"
          />
        </div>
        <h3 className="text-xl font-bold mb-1">You're All Set!</h3>
        <p className="text-sm text-muted-foreground mb-4">Your adventure is booked</p>
        <div className="relative mx-auto max-w-[240px] p-4 rounded-xl bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 border border-primary/20 mb-6">
          <Sparkles className="absolute -top-2 -right-2 w-5 h-5 text-secondary" />
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Booking Reference</p>
          <p className="text-2xl font-mono font-bold text-primary tracking-widest">{bookingReference}</p>
        </div>
        <p className="text-xs text-muted-foreground mb-6">Confirmation sent to {customerEmail}</p>
        <div className="space-y-2">
          <Button className="w-full gap-2" onClick={() => navigate("/dashboard/my-trips")}>
            View My Bookings <ArrowRight className="w-4 h-4" />
          </Button>
          <Button variant="ghost" className="w-full" onClick={onCancel}>Close</Button>
        </div>
      </motion.div>
    );
  }

  /* ── Step Indicator ── */
  const StepIndicator = () => (
    <div className="relative flex items-center justify-between mb-8 px-2">
      {/* Progress line */}
      <div className="absolute top-5 left-8 right-8 h-[2px] bg-border">
        <motion.div
          className="h-full bg-gradient-to-r from-primary to-secondary"
          initial={false}
          animate={{ width: `${((step - 1) / 2) * 100}%` }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
        />
      </div>
      {STEP_META.map((meta, i) => {
        const s = i + 1;
        const Icon = meta.icon;
        const isActive = step >= s;
        return (
          <div key={s} className="relative z-10 flex flex-col items-center gap-1">
            <motion.div
              animate={{
                scale: step === s ? 1.1 : 1,
                boxShadow: step === s ? "0 0 20px hsl(var(--primary) / 0.3)" : "none",
              }}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-300",
                isActive
                  ? "bg-gradient-to-br from-primary to-secondary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {step > s ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
            </motion.div>
            <span className={cn("text-[10px] font-medium", isActive ? "text-foreground" : "text-muted-foreground")}>
              {meta.label}
            </span>
          </div>
        );
      })}
    </div>
  );

  /* ── Counter Component ── */
  const Counter = ({
    label,
    sublabel,
    value,
    onDecrease,
    onIncrease,
    disableDecrease,
    disableIncrease,
  }: {
    label: string;
    sublabel: string;
    value: number;
    onDecrease: () => void;
    onIncrease: () => void;
    disableDecrease: boolean;
    disableIncrease: boolean;
  }) => (
    <div className="flex items-center justify-between py-3">
      <div>
        <p className="font-medium text-sm">{label}</p>
        <p className="text-xs text-muted-foreground">{sublabel}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 rounded-full border-border"
          onClick={onDecrease}
          disabled={disableDecrease}
        >
          <Minus className="w-3 h-3" />
        </Button>
        <motion.span
          key={value}
          initial={{ y: -8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="w-8 text-center font-semibold text-sm"
        >
          {value}
        </motion.span>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 rounded-full border-border"
          onClick={onIncrease}
          disabled={disableIncrease}
        >
          <Plus className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );

  /* ── Live Price Badge ── */
  const PriceBadge = () => (
    <motion.div
      layout
      className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-primary/10 via-secondary/5 to-transparent border border-primary/15"
    >
      <div className="flex items-center gap-2">
        <Shield className="w-4 h-4 text-primary" />
        <span className="text-xs text-muted-foreground">Estimated total</span>
      </div>
      <motion.span
        key={pricing.total}
        initial={{ scale: 1.2 }}
        animate={{ scale: 1 }}
        className="font-bold text-primary"
      >
        {sym(service.currency)}{pricing.total.toLocaleString()}
      </motion.span>
    </motion.div>
  );

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
  };

  return (
    <div className="space-y-4">
      <StepIndicator />
      <PriceBadge />

      <AnimatePresence mode="wait" custom={step}>
        {/* ── Step 1: Dates & Guests ── */}
        {step === 1 && (
          <motion.div
            key="step1"
            custom={1}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25 }}
            className="space-y-4 pt-2"
          >
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Check In", date: startDate, setDate: (d: Date | undefined) => { setStartDate(d); if (d && (!endDate || endDate <= d)) setEndDate(addDays(d, 1)); }, disabledFn: (d: Date) => d < new Date() },
                { label: "Check Out", date: endDate, setDate: setEndDate, disabledFn: (d: Date) => d <= (startDate || new Date()) },
              ].map((cfg) => (
                <div key={cfg.label}>
                  <Label className="text-xs text-muted-foreground">{cfg.label}</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal h-11 mt-1",
                          !cfg.date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                        {cfg.date ? format(cfg.date, "MMM dd") : "Select"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={cfg.date}
                        onSelect={cfg.setDate}
                        disabled={cfg.disabledFn}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              ))}
            </div>

            {startDate && endDate && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                className="text-center"
              >
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-medium">
                  <CalendarIcon className="w-3 h-3" />
                  {getDuration()} {service.price_per}(s)
                </span>
              </motion.div>
            )}

            <Separator />

            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold">Travelers</span>
            </div>
            <Counter
              label="Adults"
              sublabel="Age 13+"
              value={adults}
              onDecrease={() => setAdults(Math.max(1, adults - 1))}
              onIncrease={() => setAdults(Math.min(maxCapacity - children, adults + 1))}
              disableDecrease={adults <= 1}
              disableIncrease={totalGuests >= maxCapacity}
            />
            <Counter
              label="Children"
              sublabel="Age 2-12"
              value={children}
              onDecrease={() => setChildren(Math.max(0, children - 1))}
              onIncrease={() => setChildren(Math.min(maxCapacity - adults, children + 1))}
              disableDecrease={children <= 0}
              disableIncrease={totalGuests >= maxCapacity}
            />
            <p className="text-[10px] text-muted-foreground text-right">Max {maxCapacity} guests</p>

            <Button className="w-full gap-2" onClick={() => setStep(2)} disabled={!startDate || !endDate}>
              Continue <ArrowRight className="w-4 h-4" />
            </Button>
          </motion.div>
        )}

        {/* ── Step 2: Extras ── */}
        {step === 2 && (
          <motion.div
            key="step2"
            custom={1}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25 }}
            className="space-y-4 pt-2"
          >
            <p className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-secondary" /> Enhance Your Trip
            </p>

            <div className="grid grid-cols-2 gap-2">
              {EXTRAS.map((extra) => {
                const selected = selectedExtras.includes(extra.id);
                return (
                  <motion.button
                    key={extra.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleExtraToggle(extra.id)}
                    className={cn(
                      "relative p-3 rounded-xl border text-left transition-all duration-200",
                      selected
                        ? "border-primary bg-primary/5 shadow-[0_0_15px_hsl(var(--primary)/0.1)]"
                        : "border-border hover:border-primary/40"
                    )}
                  >
                    {selected && (
                      <motion.div
                        layoutId="extra-check"
                        className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center"
                      >
                        <Check className="w-3 h-3 text-primary-foreground" />
                      </motion.div>
                    )}
                    <span className="text-xl mb-1 block">{extra.icon}</span>
                    <p className="text-xs font-medium leading-tight">{extra.label}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      +{sym(service.currency)}{extra.price}
                    </p>
                  </motion.button>
                );
              })}
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Special Requests</Label>
              <Textarea
                placeholder="Any special requirements..."
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="mt-1 min-h-[60px] text-sm"
              />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 gap-1" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4" /> Back
              </Button>
              <Button className="flex-1 gap-1" onClick={() => setStep(3)}>
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── Step 3: Contact & Confirm ── */}
        {step === 3 && (
          <motion.div
            key="step3"
            custom={1}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25 }}
            className="space-y-4 pt-2"
          >
            <p className="text-sm font-semibold flex items-center gap-2">
              <User className="w-4 h-4 text-primary" /> Your Details
            </p>

            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground">Full Name *</Label>
                <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="John Doe" className="mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Email *</Label>
                <Input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="john@example.com" className="mt-1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Phone (Optional)</Label>
                <Input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+1 234 567 8900" className="mt-1" />
              </div>
            </div>

            <Separator />

            {/* Price Breakdown */}
            <div className="space-y-2 p-3 rounded-xl bg-muted/50">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">
                  {sym(service.currency)}{service.base_price} × {pricing.duration} {service.price_per}(s)
                </span>
                <span>{sym(service.currency)}{pricing.subtotal}</span>
              </div>
              {pricing.extraGuestsCharge > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Extra guests</span>
                  <span>{sym(service.currency)}{pricing.extraGuestsCharge}</span>
                </div>
              )}
              {pricing.extrasTotal > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Extras</span>
                  <span>{sym(service.currency)}{pricing.extrasTotal}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-sm pt-1">
                <span>Total</span>
                <span className="text-primary">{sym(service.currency)}{pricing.total.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 gap-1" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4" /> Back
              </Button>
              <Button
                className="flex-1 gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-primary-foreground"
                onClick={handleSubmit}
                disabled={isSubmitting || !customerName || !customerEmail}
              >
                {isSubmitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Booking...</>
                ) : (
                  <><Plane className="w-4 h-4" /> Confirm</>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Button variant="ghost" className="w-full text-xs text-muted-foreground" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
