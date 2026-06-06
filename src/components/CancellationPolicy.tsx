import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface CancellationPolicyT {
  free_until_hours?: number;
  partial_refund_until_hours?: number;
  partial_refund_percent?: number;
  non_refundable_after_hours?: number;
}

interface Props {
  policy?: CancellationPolicyT | null;
  checkInDate?: Date | string | null;
  compact?: boolean;
}

function fmt(d: Date) {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** 3-step cancellation timeline (free → partial → non-refundable). */
export function CancellationPolicy({ policy, checkInDate, compact }: Props) {
  const { t } = useTranslation();
  if (!policy) return null;

  const checkIn = checkInDate ? new Date(checkInDate) : null;
  const ms = (h: number) => h * 60 * 60 * 1000;

  const freeUntil      = checkIn && policy.free_until_hours != null
    ? new Date(checkIn.getTime() - ms(policy.free_until_hours)) : null;
  const partialUntil   = checkIn && policy.partial_refund_until_hours != null
    ? new Date(checkIn.getTime() - ms(policy.partial_refund_until_hours)) : null;
  const noRefundAfter  = checkIn && policy.non_refundable_after_hours != null
    ? new Date(checkIn.getTime() - ms(policy.non_refundable_after_hours)) : null;

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>{t("freeCancellation")}</span>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-border p-4 bg-card">
      <h3 className="text-sm font-semibold">{t("hotels:policy", "Cancellation policy")}</h3>
      <ol className="space-y-2.5">
        <li className="flex items-start gap-3">
          <CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-500 shrink-0" />
          <span className="text-sm">
            {freeUntil
              ? t("hotels:policyFree", { date: fmt(freeUntil) })
              : `Free cancellation up to ${policy.free_until_hours ?? 48}h before check-in`}
          </span>
        </li>
        {policy.partial_refund_percent ? (
          <li className="flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-500 shrink-0" />
            <span className="text-sm">
              {partialUntil
                ? t("hotels:policyPartial", { date: fmt(partialUntil), percent: policy.partial_refund_percent })
                : `${policy.partial_refund_percent}% refund up to ${policy.partial_refund_until_hours ?? 24}h before check-in`}
            </span>
          </li>
        ) : null}
        <li className="flex items-start gap-3">
          <XCircle className="h-4 w-4 mt-0.5 text-rose-500 shrink-0" />
          <span className="text-sm">
            {noRefundAfter
              ? t("hotels:policyNone", { date: fmt(noRefundAfter) })
              : "Non-refundable after that"}
          </span>
        </li>
      </ol>
    </div>
  );
}
