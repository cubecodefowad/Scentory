"use client";

import { formatAverage, type ReviewSummary } from "@/lib/reviews";
import { cn } from "@/lib/ui";

export function RatingSummary({
  summary,
  size = "sm",
  className,
}: {
  summary: ReviewSummary;
  size?: "sm" | "lg";
  className?: string;
}) {
  if (summary.count === 0) {
    return <span className={cn("text-[11px] text-ink-soft", className)}>No ratings yet</span>;
  }

  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)}>
      <span
        className={cn(
          "num font-semibold leading-none tracking-[-0.01em]",
          size === "lg" ? "text-[30px]" : "text-[12px]",
        )}
      >
        {formatAverage(summary.average)}
      </span>
      {size === "lg" ? (
        <span className="text-[12px] text-ink-soft">out of 5</span>
      ) : null}
      <span className={cn("text-ink-soft", size === "lg" ? "text-[12px]" : "text-[11px]")}>
        · {summary.count} {summary.count === 1 ? "rating" : "ratings"}
      </span>
    </span>
  );
}

export function RatingDistribution({ summary }: { summary: ReviewSummary }) {
  if (summary.count === 0) return null;
  const max = Math.max(1, ...summary.distribution);
  return (
    <div className="mt-3 w-full max-w-[240px] space-y-1" aria-hidden>
      {[5, 4, 3, 2, 1].map((stars) => (
        <div key={stars} className="flex items-center gap-2">
          <span className="num w-3 text-right text-[10px] text-ink-soft">{stars}</span>
          <span className="h-[4px] flex-1 overflow-hidden rounded-full bg-surface-2">
            <span
              className="block h-full rounded-full bg-accent/70"
              style={{ width: `${(summary.distribution[stars - 1] / max) * 100}%` }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}
