import { supabase } from "@/integrations/supabase/client";

export type PayableTable = "bookings" | "business_bookings" | "hotel_bookings" | "food_orders";

/**
 * Creates a Stripe Checkout session for an existing booking row and redirects
 * the browser to it. Returns false when checkout could not be started.
 */
export async function startBookingPayment(table: PayableTable, bookingId: string) {
  const { data, error } = await supabase.functions.invoke("create-booking-payment", {
    body: { table, bookingId },
  });
  if (error) {
    const details = "context" in (error as any) ? await (error as any).context?.text?.() : error.message;
    throw new Error(details || error.message);
  }
  if (data?.alreadyPaid) return "already_paid" as const;
  if (!data?.url) throw new Error(data?.error || "Could not start checkout");
  window.location.href = data.url as string;
  return "redirecting" as const;
}

export async function verifyBookingPayment(sessionId: string) {
  const { data, error } = await supabase.functions.invoke("verify-booking-payment", {
    body: { sessionId },
  });
  if (error) {
    const details = "context" in (error as any) ? await (error as any).context?.text?.() : error.message;
    throw new Error(details || error.message);
  }
  return data as {
    paid: boolean;
    status: string;
    amount_total: number | null;
    currency: string | null;
    table: PayableTable;
    bookingId: string;
  };
}

/** Where to send the traveler after a successful payment for each booking type. */
export function bookingDetailPath(table: PayableTable, bookingId: string) {
  switch (table) {
    case "hotel_bookings":
      return `/hotels/booking/${bookingId}`;
    case "food_orders":
      return `/food/orders`;
    case "business_bookings":
      return `/dashboard/my-trips`;
    default:
      return `/booking/${bookingId}`;
  }
}
