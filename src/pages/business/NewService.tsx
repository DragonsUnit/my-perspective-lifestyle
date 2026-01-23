import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ServiceForm from "@/components/business/ServiceForm";

export default function NewService() {
  const { profile } = useOutletContext<{ profile: any }>();

  if (!profile?.id) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/business/services">
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold">Add New Service</h1>
          <p className="text-muted-foreground">Create a new listing for your business</p>
        </div>
      </div>

      <ServiceForm businessId={profile.id} mode="create" />
    </motion.div>
  );
}
