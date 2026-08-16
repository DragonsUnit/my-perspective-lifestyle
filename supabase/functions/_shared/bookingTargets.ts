// Shared config describing which booking tables can be paid for and how to read them.
export interface BookingTarget {
  table: string;
  amountCol: string;
  currencyCol: string | null;
  ownerCol: string;
  emailCol: string | null;
  labelCol: string | null;
  /** status value to set once payment succeeds */
  paidStatus: string | null;
  statusCol: string | null;
}

export const BOOKING_TARGETS: Record<string, BookingTarget> = {
  bookings: {
    table: "bookings",
    amountCol: "total_price",
    currencyCol: "currency",
    ownerCol: "user_id",
    emailCol: "email",
    labelCol: "destination_name",
    paidStatus: "confirmed",
    statusCol: "status",
  },
  business_bookings: {
    table: "business_bookings",
    amountCol: "total_amount",
    currencyCol: "currency",
    ownerCol: "customer_id",
    emailCol: "customer_email",
    labelCol: "booking_reference",
    paidStatus: "confirmed",
    statusCol: "status",
  },
  hotel_bookings: {
    table: "hotel_bookings",
    amountCol: "total_amount",
    currencyCol: "currency",
    ownerCol: "user_id",
    emailCol: "guest_email",
    labelCol: "booking_reference",
    paidStatus: "confirmed",
    statusCol: "status",
  },
  food_orders: {
    table: "food_orders",
    amountCol: "total",
    currencyCol: null,
    ownerCol: "user_id",
    emailCol: null,
    labelCol: "order_number",
    paidStatus: "confirmed",
    statusCol: "status",
  },
};

/** Currencies Stripe treats as zero-decimal. */
const ZERO_DECIMAL = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG",
  "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export function toMinorUnits(amount: number, currency: string): number {
  const cur = currency.toUpperCase();
  return ZERO_DECIMAL.has(cur) ? Math.round(amount) : Math.round(amount * 100);
}
