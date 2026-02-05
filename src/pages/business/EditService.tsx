import { useState, useEffect } from "react";
import { useParams, useOutletContext, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import ServiceForm from "@/components/business/ServiceForm";

interface ServiceData {
  id: string;
  title: string;
  short_description: string | null;
  description: string | null;
  category: string;
  subcategory: string | null;
  base_price: number;
  currency: string;
  price_per: string;
  max_capacity: number | null;
  duration_minutes: number | null;
  location: string | null;
  cancellation_policy: string | null;
  dynamic_pricing_enabled: boolean;
  status: "draft" | "active" | "paused";
  images: string[];
  amenities: string[];
  inclusions: string[];
}

export default function EditService() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useOutletContext<{ profile: any }>();
  const [service, setService] = useState<ServiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id && profile?.id) {
      fetchService();
    }
  }, [id, profile?.id]);

  const fetchService = async () => {
    try {
      const { data, error } = await supabase
        .from("business_services")
        .select("*")
        .eq("id", id)
        .eq("business_id", profile.id)
        .single();

      if (error) throw error;
      if (!data) throw new Error("Service not found");

      const parseJsonArray = (arr: unknown): string[] => {
        if (!Array.isArray(arr)) return [];
        return arr.filter((item): item is string => typeof item === "string");
      };

      setService({
        ...data,
        images: parseJsonArray(data.images),
        amenities: parseJsonArray(data.amenities),
        inclusions: parseJsonArray(data.inclusions),
        status: data.status as "draft" | "active" | "paused",
      });
    } catch (err: any) {
      console.error("Error fetching service:", err);
      setError(err.message || "Failed to load service");
    } finally {
      setLoading(false);
    }
  };

  if (!profile?.id) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-destructive">{error || "Service not found"}</p>
        <Button asChild variant="outline">
          <Link to="/business/services">Back to Services</Link>
        </Button>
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
          <h1 className="text-2xl font-display font-bold">Edit Service</h1>
          <p className="text-muted-foreground">Update your listing details</p>
        </div>
      </div>

      <ServiceForm 
        businessId={profile.id} 
        mode="edit" 
        initialData={service} 
      />
    </motion.div>
  );
}
