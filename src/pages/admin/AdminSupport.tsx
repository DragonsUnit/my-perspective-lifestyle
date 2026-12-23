import Seo from "@/components/Seo";
import { SupportInbox } from "@/components/support/SupportInbox";

export default function AdminSupport() {
  return (
    <>
      <Seo
        title="Support tickets — Aero Admin"
        description="Review traveler support tickets, reply to conversations, and manage ticket status."
        noindex
      />
      <SupportInbox admin />
    </>
  );
}
