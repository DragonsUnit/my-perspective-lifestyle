import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, AlertTriangle, ArrowRight, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bookingDetailPath, verifyBookingPayment, PayableTable } from "@/lib/payments";

export default function PaymentSuccess() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id") || "";
  const table = (params.get("table") || "bookings") as PayableTable;
  const bookingId = params.get("booking") || "";
  const supportParams = new URLSearchParams({ category: "payment" });
  if (bookingId) {
    supportParams.set("booking", bookingId);
    supportParams.set("table", table);
  }
  const supportPath = `/dashboard/support?${supportParams.toString()}`;

  const [state, setState] = useState<"checking" | "paid" | "pending" | "error">("checking");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!sessionId) {
      setState("error");
      setMessage("Missing checkout session.");
      return;
    }
    verifyBookingPayment(sessionId)
      .then((res) => setState(res.paid ? "paid" : "pending"))
      .catch((e) => {
        setState("error");
        setMessage(e.message);
      });
  }, [sessionId]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-primary/5 via-background to-background">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-lg"
      >
        {state === "checking" && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
            <h1 className="mt-4 text-xl font-bold">Confirming your payment…</h1>
            <p className="mt-1 text-sm text-muted-foreground">This only takes a moment.</p>
          </>
        )}

        {state === "paid" && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            </div>
            <h1 className="mt-4 text-2xl font-bold">Payment confirmed</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your booking is secured. A confirmation is on its way to your inbox.
            </p>
            <div className="mt-6 space-y-2">
              <Button asChild className="w-full gap-2">
                <Link to={bookingDetailPath(table, bookingId)}>
                  View booking <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="ghost" className="w-full">
                <Link to="/dashboard">Back to dashboard</Link>
              </Button>
            </div>
          </>
        )}

        {state === "pending" && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
            <h1 className="mt-4 text-xl font-bold">Payment is still processing</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Some payment methods take a few minutes to clear. We'll update your booking automatically.
            </p>
            <div className="mt-6 space-y-2">
              <Button asChild variant="outline" className="w-full">
                <Link to={bookingDetailPath(table, bookingId)}>View booking</Link>
              </Button>
              <Button asChild variant="ghost" className="w-full gap-2">
                <Link to={supportPath}><LifeBuoy className="h-4 w-4" />Get help with this booking</Link>
              </Button>
            </div>
          </>
        )}

        {state === "error" && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/15">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <h1 className="mt-4 text-xl font-bold">We couldn't verify the payment</h1>
            <p className="mt-1 break-words text-sm text-muted-foreground">{message}</p>
            <div className="mt-6 space-y-2">
              <Button asChild className="w-full gap-2">
                <Link to={supportPath}><LifeBuoy className="h-4 w-4" />Open a support ticket</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to={bookingDetailPath(table, bookingId)}>Open booking</Link>
              </Button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
