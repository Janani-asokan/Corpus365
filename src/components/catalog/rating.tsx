import { Star } from "lucide-react";
import { cn } from "@/lib/cn";

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={cn("size-4", i <= Math.round(value) ? "fill-brand text-brand" : "text-line-strong")} />
      ))}
    </span>
  );
}

/** Shows a rating only when there are real reviews; never a placeholder score. */
export function RatingSummary({ average, count, className }: { average: number | null; count: number; className?: string }) {
  if (average === null || count === 0) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", className)}>
      <Stars value={average} />
      <span className="font-medium text-ink">{average.toFixed(1)}</span>
      <span className="text-ink-muted">({count})</span>
    </span>
  );
}
