import { motion } from "framer-motion";
import { Star, MapPin, Heart, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface HotelCardInlineProps {
  hotel: any;
  onViewDetail: () => void;
}

export const HotelCardInline = ({ hotel, onViewDetail }: HotelCardInlineProps) => {
  const coverImage = hotel.cover_image || hotel.images?.[0] || "/placeholder.svg";
  const price = hotel.min_price_per_night || hotel.hotel_rooms?.[0]?.base_price_per_night;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="group rounded-xl border border-border/60 bg-background overflow-hidden hover:border-primary/30 hover:shadow-md transition-all cursor-pointer"
      onClick={onViewDetail}
    >
      <div className="flex gap-3 p-2.5">
        {/* Image */}
        <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-muted">
          <img
            src={coverImage}
            alt={hotel.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
          />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <h4 className="font-semibold text-xs text-foreground truncate group-hover:text-primary transition-colors">
              {hotel.name}
            </h4>
            <div className="flex items-center gap-1 text-muted-foreground mt-0.5">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="text-[11px] truncate">{hotel.city}{hotel.country ? `, ${hotel.country}` : ""}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              {hotel.average_rating && (
                <>
                  <Star className="w-3 h-3 text-secondary fill-secondary" />
                  <span className="text-[11px] font-semibold">{Number(hotel.average_rating).toFixed(1)}</span>
                </>
              )}
              {hotel.mood_tags?.length > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium ml-1">
                  {hotel.mood_tags[0]}
                </span>
              )}
            </div>
            {price && (
              <div className="text-right">
                <span className="text-xs font-bold text-foreground">${price}</span>
                <span className="text-[10px] text-muted-foreground">/night</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
