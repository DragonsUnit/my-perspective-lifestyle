import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Loader2, MapPin } from "lucide-react";
import { useMapboxToken } from "@/hooks/useMapbox";

interface Suggestion {
  id: string;
  place_name: string;
  text: string;
  center: [number, number];
}

interface Props {
  value: string;
  onChange: (text: string) => void;
  onSelect: (s: { label: string; lng: number; lat: number }) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  proximity?: { lng: number; lat: number } | null;
  className?: string;
  inputClassName?: string;
  rightSlot?: React.ReactNode;
}

export default function AddressAutocomplete({
  value, onChange, onSelect, placeholder, icon, proximity, className, inputClassName, rightSlot,
}: Props) {
  const { token } = useMapboxToken();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Suggestion[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounce = useRef<number | null>(null);

  useEffect(() => {
    if (!token) return;
    if (!value || value.trim().length < 2) { setItems([]); return; }
    if (debounce.current) window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(async () => {
      setLoading(true);
      try {
        const prox = proximity ? `&proximity=${proximity.lng},${proximity.lat}` : "";
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(value)}.json?limit=5&autocomplete=true${prox}&access_token=${token}`;
        const r = await fetch(url);
        const d = await r.json();
        setItems((d?.features || []).map((f: any) => ({
          id: f.id, place_name: f.place_name, text: f.text, center: f.center,
        })));
        setOpen(true);
      } catch { setItems([]); } finally { setLoading(false); }
    }, 220);
  }, [value, token, proximity?.lng, proximity?.lat]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <div className="relative">
        {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</div>}
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => items.length && setOpen(true)}
          placeholder={placeholder}
          className={cn(icon ? "pl-9" : "", rightSlot ? "pr-24" : "", "h-11 rounded-xl bg-background/80", inputClassName)}
        />
        {rightSlot && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{rightSlot}</div>}
        {loading && <Loader2 className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {open && items.length > 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-popover border border-border rounded-xl shadow-xl overflow-hidden max-h-72 overflow-y-auto">
          {items.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onSelect({ label: s.place_name, lng: s.center[0], lat: s.center[1] });
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 hover:bg-accent/50 flex items-start gap-2 border-b border-border/50 last:border-0"
            >
              <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{s.text}</p>
                <p className="text-xs text-muted-foreground truncate">{s.place_name}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
