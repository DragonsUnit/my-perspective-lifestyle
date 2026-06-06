import { ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  stayDate?: string | Date | null;
  className?: string;
}

export function VerifiedReviewBadge({ stayDate, className = "" }: Props) {
  const { t } = useTranslation();
  const label = stayDate
    ? `${t("reviews:verifiedBadge", "Verified guest")} · ${new Date(stayDate).toLocaleDateString(undefined, { month: "short", year: "numeric" })}`
    : t("reviews:verifiedBadge", "Verified guest");
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-xs font-medium ${className}`}>
      <ShieldCheck className="h-3 w-3" />
      {label}
    </span>
  );
}
