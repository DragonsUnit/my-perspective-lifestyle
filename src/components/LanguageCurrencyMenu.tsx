import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { SUPPORTED_LANGUAGES } from "@/i18n";
import { SUPPORTED_CURRENCIES, useCurrency } from "@/contexts/CurrencyContext";

export function LanguageCurrencyMenu() {
  const { i18n, t } = useTranslation();
  const { currency, setCurrency } = useCurrency();
  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === i18n.language.split("-")[0]) ?? SUPPORTED_LANGUAGES[0];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Globe className="h-4 w-4" />
          <span className="hidden sm:inline">{currentLang.flag} {currency}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="grid grid-cols-2 gap-0">
          <div className="border-r border-border p-3">
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase">{t("language")}</p>
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {SUPPORTED_LANGUAGES.map(l => (
                <button
                  key={l.code}
                  onClick={() => i18n.changeLanguage(l.code)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm hover:bg-accent text-left ${
                    currentLang.code === l.code ? "bg-accent font-medium" : ""
                  }`}
                >
                  <span>{l.flag}</span>
                  <span>{l.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="p-3">
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase">{t("currency")}</p>
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {SUPPORTED_CURRENCIES.map(c => (
                <button
                  key={c.code}
                  onClick={() => setCurrency(c.code)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-sm hover:bg-accent text-left ${
                    currency === c.code ? "bg-accent font-medium" : ""
                  }`}
                >
                  <span>{c.code}</span>
                  <span className="text-muted-foreground">{c.symbol}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
