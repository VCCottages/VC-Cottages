"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            "h-4 w-4",
            i <= Math.round(rating) ? "fill-gold text-gold" : "fill-sand text-sand"
          )}
        />
      ))}
    </span>
  );
}

export function RatingBadge({ rating, reviewCount }: { rating: number; reviewCount: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Star className="h-4 w-4 fill-ember text-ember" />
      <span className="font-semibold text-bark">{rating.toFixed(2)}</span>
      <span className="text-muted-foreground">· {reviewCount} reviews</span>
    </span>
  );
}
