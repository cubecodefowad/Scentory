"use client";

import Link from "next/link";
import { ArrowUpRight, Bookmark, Check, Plus } from "lucide-react";
import { AccordRibbon } from "./AccordRibbon";
import { Bottle } from "./Bottle";
import { RatingSummary } from "./RatingSummary";
import { summariseReviews } from "@/lib/reviews";
import { useScentory } from "@/lib/store";
import type { Fragrance, Recommendation } from "@/lib/types";
import { cn, releaseYear } from "@/lib/ui";

type Props = {
  fragrance: Fragrance;
  recommendation: Recommendation;
  saved?: boolean;
  owned?: boolean;
  onSave: (fragrance: Fragrance) => void;
  onAdd: (fragrance: Fragrance) => void;
  className?: string;
};

export function RecommendationCard({
  fragrance,
  recommendation,
  saved,
  owned,
  onSave,
  onAdd,
  className,
}: Props) {
  const { reviews } = useScentory();
  const rating = summariseReviews(
    reviews.filter((review) => review.fragranceId === fragrance.id),
  );

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow)]",
        className,
      )}
    >
      <div className="flex gap-4 p-4">
        <Link
          href={`/fragrance/${fragrance.id}`}
          className="flex h-[96px] w-[76px] shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2"
          aria-label={`Open ${fragrance.name}`}
        >
          <Bottle
            accords={fragrance.accords}
            className="h-[78px]"
            label={`${fragrance.name} bottle illustration`}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] text-ink-soft">{fragrance.brand}</p>
              <Link href={`/fragrance/${fragrance.id}`} className="group">
                <h3 className="mt-0.5 text-[17px] font-semibold leading-snug tracking-[-0.02em] transition-colors group-hover:text-accent">
                  {fragrance.name}
                </h3>
              </Link>
            </div>
            <span
              className="num shrink-0 rounded-md bg-surface-2 px-2 py-1 text-[11px] font-medium text-ink"
              title="Match with your request"
            >
              {recommendation.score}%
            </span>
          </div>
          <p className="mt-0.5 truncate text-[12px] text-ink-soft">
            {fragrance.concentration} · {releaseYear(fragrance.year)} · {fragrance.family}
          </p>
          <div className="mt-1">
            <RatingSummary summary={rating} />
          </div>
          <AccordRibbon accords={fragrance.accords} className="mt-2.5" count={4} />
          {recommendation.matched.length > 0 ? (
            <p className="mt-2 line-clamp-2 text-[12px] text-ink-soft">
              {recommendation.matched.slice(0, 4).join(" · ")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5 border-t border-line px-4 py-3">
        {recommendation.reasons.slice(0, 2).map((reason) => (
          <p key={reason} className="flex gap-2 text-[13px] leading-relaxed">
            <Check size={13} strokeWidth={2} className="mt-[3px] shrink-0 text-ink-soft" />
            <span>{reason}</span>
          </p>
        ))}
        {recommendation.drawbacks.slice(0, 1).map((drawback) => (
          <p key={drawback} className="flex gap-2 text-[13px] leading-relaxed text-ink-soft">
            <span aria-hidden className="mt-[2px] shrink-0">
              –
            </span>
            <span>{drawback}</span>
          </p>
        ))}
      </div>

      <div className="mt-auto flex items-center gap-1 border-t border-line px-3 py-2">
        <button
          type="button"
          onClick={() => onAdd(fragrance)}
          className="btn btn-ghost btn-sm"
          aria-label={`Add ${fragrance.name} to collection`}
        >
          {owned ? <Check size={14} strokeWidth={1.9} /> : <Plus size={14} strokeWidth={1.9} />}
          {owned ? "Owned" : "Collection"}
        </button>
        <button
          type="button"
          onClick={() => onSave(fragrance)}
          className="btn btn-ghost btn-sm"
          aria-label={`Save ${fragrance.name} to wishlist`}
        >
          <Bookmark
            size={14}
            strokeWidth={1.9}
            className={saved ? "fill-accent text-accent" : ""}
          />
          {saved ? "Saved" : "Save"}
        </button>
        <Link
          href={`/fragrance/${fragrance.id}`}
          className="btn btn-ghost btn-sm ml-auto"
          aria-label={`Open ${fragrance.name}`}
        >
          Details
          <ArrowUpRight size={13} strokeWidth={1.9} />
        </Link>
      </div>
    </article>
  );
}
