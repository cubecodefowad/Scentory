"use client";

import Link from "next/link";
import { Bottle } from "./Bottle";
import { AccordRibbon } from "./AccordRibbon";
import { RatingSummary } from "./RatingSummary";
import { summariseReviews } from "@/lib/reviews";
import { useScentory } from "@/lib/store";
import type { Fragrance } from "@/lib/types";
import { cn, releaseYear } from "@/lib/ui";

type Props = {
  fragrance: Fragrance;
  score?: number;
  note?: string;
  className?: string;
};

export function FragranceCard({ fragrance, score, note, className }: Props) {
  const { reviews } = useScentory();
  const topAccord = [...fragrance.accords].sort((a, b) => b.weight - a.weight)[0];
  const rating = summariseReviews(
    reviews.filter((review) => review.fragranceId === fragrance.id),
  );

  return (
    <Link
      href={`/fragrance/${fragrance.id}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow)] transition-colors duration-150 hover:border-line-strong",
        className,
      )}
    >
      <div className="relative flex h-[160px] items-center justify-center border-b border-line bg-surface-2">
        <Bottle
          accords={fragrance.accords}
          className="h-[110px]"
          label={`${fragrance.name} bottle illustration`}
        />
        {typeof score === "number" ? (
          <span className="num absolute right-3 top-3 rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-ink">
            {score}%
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-[12px] text-ink-soft">{fragrance.brand}</p>
        <h3 className="mt-0.5 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.02em]">
          {fragrance.name}
        </h3>
        <p className="mt-0.5 truncate text-[13px] text-ink-soft">
          {fragrance.concentration} · {releaseYear(fragrance.year)}
        </p>
        <div className="mt-1">
          <RatingSummary summary={rating} />
        </div>

        <AccordRibbon accords={fragrance.accords} className="mt-3" />

        <div className="mt-2.5 flex items-end justify-between gap-2">
          <span className="text-[12px] text-ink-soft">{topAccord.name}</span>
          {note ? <span className="num text-[12px] text-ink-soft">{note}</span> : null}
        </div>
      </div>
    </Link>
  );
}
