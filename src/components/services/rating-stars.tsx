import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function RatingStars({
  rating,
  count,
  className,
  size = 14,
}: {
  rating: number;
  count?: number;
  className?: string;
  size?: number;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)} aria-label={`Rated ${rating.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ""}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          width={size}
          height={size}
          className={i <= Math.round(rating) ? "fill-lime-brand text-lime-brand" : "text-border"}
          aria-hidden
        />
      ))}
      <span className="ml-1 text-xs font-medium text-muted-foreground">
        {rating > 0 ? rating.toFixed(1) : "New"}
        {count !== undefined && count > 0 ? ` (${count})` : ""}
      </span>
    </span>
  );
}
