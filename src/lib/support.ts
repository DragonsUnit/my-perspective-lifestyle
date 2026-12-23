import type { Database } from "@/integrations/supabase/types";

export type SupportTicket = Database["public"]["Tables"]["support_tickets"]["Row"];
export type SupportTicketMessage = Database["public"]["Tables"]["support_ticket_messages"]["Row"];

export const TICKET_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const SUPPORT_CATEGORIES = [
  { value: "payment", label: "Payment issue" },
  { value: "booking", label: "Booking problem" },
  { value: "cancellation", label: "Cancellation or refund" },
  { value: "technical", label: "Technical issue" },
  { value: "general", label: "Something else" },
] as const;

export const SUPPORT_BOOKING_TABLES = [
  "bookings",
  "business_bookings",
  "hotel_bookings",
  "food_orders",
  "ride_bookings",
] as const;

export function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
}

export function normalizeBookingTable(value: string | null) {
  return SUPPORT_BOOKING_TABLES.find((table) => table === value) ?? null;
}

export function ticketStatusLabel(status: string) {
  return status === "in_progress"
    ? "In progress"
    : status.charAt(0).toUpperCase() + status.slice(1);
}

export function ticketStatusVariant(status: string): "default" | "secondary" | "outline" | "destructive" {
  if (status === "open") return "default";
  if (status === "in_progress") return "secondary";
  if (status === "closed") return "outline";
  return "secondary";
}

export function categoryLabel(category: string) {
  return SUPPORT_CATEGORIES.find((item) => item.value === category)?.label ?? category.replace(/_/g, " ");
}
