import Seo from "@/components/Seo";
import { SupportInbox } from "@/components/support/SupportInbox";

export default function Support() {
  return (
    <>
      <Seo
        title="Traveler support — Aero"
        description="Open a private support ticket, link a booking, and follow replies from the Aero travel support team."
        noindex
      />
      <SupportInbox />
    </>
  );
}
