"use client";

import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { RatingDistribution, RatingSummary } from "@/components/RatingSummary";
import { SectionHeader } from "@/components/SectionHeader";
import { summariseReviews, type ReviewInsight } from "@/lib/reviews";
import { useScentory } from "@/lib/store";
import type { Review } from "@/lib/types";
import { cn } from "@/lib/ui";

type Draft = {
  rating: number;
  longevity: number | null;
  projection: number | null;
  sillage: number | null;
  wouldBuyAgain: boolean | null;
  occasion: string;
  text: string;
};

const EMPTY: Draft = {
  rating: 4,
  longevity: null,
  projection: null,
  sillage: null,
  wouldBuyAgain: null,
  occasion: "",
  text: "",
};

function MetricSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      <select
        className="select h-9 text-[12.5px]"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
      >
        <option value="">Not set</option>
        {[5, 4, 3, 2, 1].map((score) => (
          <option key={score} value={score}>
            {score} / 5
          </option>
        ))}
      </select>
    </label>
  );
}

function reviewDate(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

export function ReviewsSection({ fragranceId }: { fragranceId: string }) {
  const store = useScentory();
  const reviews = useMemo(
    () =>
      store.reviews
        .filter((review) => review.fragranceId === fragranceId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [store.reviews, fragranceId],
  );
  const summary = useMemo(() => summariseReviews(reviews), [reviews]);
  const mineId = store.account.userId ?? "local";
  const mine = reviews.find((review) => review.userId === mineId);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [insight, setInsight] = useState<ReviewInsight | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [insightLimited, setInsightLimited] = useState(false);
  const [writeMessage, setWriteMessage] = useState<string | null>(null);

  const signature = reviews.map((review) => `${review.id}:${review.updatedAt}`).join("|");

  useEffect(() => {
    setInsightLimited(false);
    if (reviews.length < 3) {
      setInsight(null);
      return;
    }
    const key = `scentory.insight.${fragranceId}.${reviews.length}`;
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw) {
        setInsight(JSON.parse(raw) as ReviewInsight);
        return;
      }
    } catch {
      /* Session storage can be blocked. */
    }

    let active = true;
    setLoadingInsight(true);
    void fetch("/api/review-insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fragranceId, reviews }),
    })
      .then((response) => {
        if (response.status === 429) {
          if (active) setInsightLimited(true);
          return null;
        }
        return response.ok ? response.json() : null;
      })
      .then((data: ReviewInsight | null) => {
        if (!active || !data) return;
        setInsight(data);
        try {
          window.sessionStorage.setItem(key, JSON.stringify(data));
        } catch {
          /* ignore */
        }
      })
      .catch(() => {
        /* The reviews stay; only the summary is missing. */
      })
      .finally(() => {
        if (active) setLoadingInsight(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fragranceId, reviews.length, signature]);

  function startWriting() {
    setDraft(
      mine
        ? {
            rating: mine.rating,
            longevity: mine.longevity,
            projection: mine.projection,
            sillage: mine.sillage,
            wouldBuyAgain: mine.wouldBuyAgain,
            occasion: mine.occasion,
            text: mine.text,
          }
        : EMPTY,
    );
    setOpen(true);
  }

  async function save() {
    // Signed-in writes use the gate route, so one address cannot flood the table.
    if (store.account.userId) {
      try {
        const gate = await fetch("/api/review-write", { method: "POST" });
        if (gate.status === 429) {
          setWriteMessage("Too many requests. Try again in a minute.");
          return;
        }
      } catch {
        /* Offline: the local copy below still stands. */
      }
    }
    setWriteMessage(null);
    store.upsertReview({
      fragranceId,
      rating: draft.rating,
      longevity: draft.longevity,
      projection: draft.projection,
      sillage: draft.sillage,
      wouldBuyAgain: draft.wouldBuyAgain,
      occasion: draft.occasion.trim(),
      text: draft.text.trim().slice(0, 1500),
    });
    setOpen(false);
  }

  return (
    <section>
      <SectionHeader
        eyebrow="Community"
        title="Reviews"
        action={mine ? { label: "Your review", href: "#review-list" } : undefined}
      >
        Reviews are written by people using Scentory. No rating comes from the catalogue.
      </SectionHeader>

      <div className="panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="label">Average rating</p>
            <div className="mt-1">
              <RatingSummary summary={summary} size="lg" />
            </div>
            <RatingDistribution summary={summary} />
            <p className="mt-2 text-[11px] text-ink-soft">
              {store.account.email
                ? "Your review syncs to your account."
                : "On this device. Sign in to keep reviews across devices."}
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={startWriting}>
            {mine ? <Pencil size={12} strokeWidth={1.8} /> : <Plus size={12} strokeWidth={1.8} />}
            {mine ? "Edit your review" : "Write a review"}
          </button>
        </div>

        {open ? (
          <div className="mt-5 rounded-xl border border-line p-4">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-medium">{mine ? "Edit your review" : "Your review"}</p>
              <button
                type="button"
                className="btn btn-ghost h-7 w-7 px-0"
                onClick={() => setOpen(false)}
                aria-label="Close review form"
              >
                <X size={13} strokeWidth={1.8} />
              </button>
            </div>

            <div className="mt-3">
              <span className="label mb-1.5 block">Rating</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    className="chip num h-8 w-8 justify-center px-0"
                    data-active={draft.rating === score}
                    onClick={() => setDraft((prev) => ({ ...prev, rating: score }))}
                    aria-label={`${score} out of 5`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <MetricSelect
                label="Longevity"
                value={draft.longevity}
                onChange={(value) => setDraft((prev) => ({ ...prev, longevity: value }))}
              />
              <MetricSelect
                label="Projection"
                value={draft.projection}
                onChange={(value) => setDraft((prev) => ({ ...prev, projection: value }))}
              />
              <MetricSelect
                label="Sillage"
                value={draft.sillage}
                onChange={(value) => setDraft((prev) => ({ ...prev, sillage: value }))}
              />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label mb-1.5 block">Would you buy it again?</span>
                <select
                  className="select h-9 text-[12.5px]"
                  value={
                    draft.wouldBuyAgain === null ? "" : draft.wouldBuyAgain ? "yes" : "no"
                  }
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      wouldBuyAgain:
                        event.target.value === "" ? null : event.target.value === "yes",
                    }))
                  }
                >
                  <option value="">Not sure</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Occasion</span>
                <input
                  className="input h-9 text-[12.5px]"
                  value={draft.occasion}
                  maxLength={80}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, occasion: event.target.value }))
                  }
                  placeholder="Office, evening, wedding…"
                />
              </label>
            </div>

            <label className="mt-3 block">
              <span className="label mb-1.5 block">Review</span>
              <textarea
                className="input min-h-[96px] resize-y text-[13px] leading-relaxed"
                value={draft.text}
                maxLength={1500}
                onChange={(event) => setDraft((prev) => ({ ...prev, text: event.target.value }))}
                placeholder="How does it wear? What do people notice?"
              />
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={save}>
                {mine ? "Save changes" : "Publish review"}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
                Cancel
              </button>
              {writeMessage ? (
                <span className="w-full text-[11.5px] text-ink-soft">{writeMessage}</span>
              ) : null}
              {mine ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm ml-auto text-[var(--negative)]"
                  onClick={() => {
                    store.removeReview(mine.id);
                    setOpen(false);
                  }}
                >
                  <Trash2 size={12} strokeWidth={1.8} /> Delete
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-6 border-t border-line pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[13px] font-medium">What people say</p>
            {insight && insight.mode !== "none" ? (
              <span className="text-[10.5px] text-ink-soft">
                {insight.mode === "gemini" ? "Chosen by Gemini" : "Local summary"}
              </span>
            ) : null}
          </div>

          {insightLimited ? (
            <p className="mt-2 text-[12px] text-ink-soft">
              Too many requests. Try again in a minute. Your reviews are still shown below.
            </p>
          ) : reviews.length < 3 ? (
            <p className="mt-2 text-[12px] text-ink-soft">Not enough reviews yet</p>
          ) : loadingInsight && !insight ? (
            <p className="mt-2 text-[12px] text-ink-soft">Reading the reviews…</p>
          ) : insight && insight.themes.length > 0 ? (
            <>
              <p className="mt-1 text-[11px] text-ink-soft">
                Based on {insight.basis} {insight.basis === 1 ? "review" : "reviews"}.
              </p>
              <ul className="mt-3 divide-y divide-line">
                {insight.themes.map((theme) => (
                  <li key={`${theme.key}-${theme.label}`} className="py-2.5 first:pt-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-[12.5px] font-medium">{theme.label}</span>
                      <span className="text-[10.5px] uppercase tracking-[0.06em] text-ink-soft">
                        {theme.sentiment}
                      </span>
                      <span className="num ml-auto text-[10.5px] text-ink-soft">
                        {theme.mentions} {theme.mentions === 1 ? "review" : "reviews"}
                      </span>
                    </div>
                    {theme.quote ? (
                      <p className="mt-1 max-w-[62ch] text-[12px] italic leading-relaxed text-ink-soft">
                        “{theme.quote}”
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-[12px] text-ink-soft">
              Not enough reviews yet
            </p>
          )}
        </div>

        <div id="review-list" className="mt-6 space-y-3 border-t border-line pt-5">
          {reviews.length === 0 ? (
            <p className="text-[12.5px] text-ink-soft">
              No reviews yet. The first one can be yours.
            </p>
          ) : (
            reviews.map((review) => (
              <ReviewRow
                key={review.id}
                review={review}
                mine={review.userId === mineId}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function ReviewRow({ review, mine }: { review: Review; mine: boolean }) {
  const metrics = [
    review.longevity ? `Longevity ${review.longevity}/5` : null,
    review.projection ? `Projection ${review.projection}/5` : null,
    review.sillage ? `Sillage ${review.sillage}/5` : null,
    review.wouldBuyAgain === true
      ? "Would buy again"
      : review.wouldBuyAgain === false
        ? "Would not buy again"
        : null,
  ].filter((entry): entry is string => Boolean(entry));

  return (
    <article className={cn("rounded-xl border border-line p-4", mine && "bg-surface-2/40")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-[12.5px] font-medium">{mine ? "You" : "Scentory member"}</span>
          <span className="num text-[11px] text-ink-soft">{review.rating}/5</span>
        </div>
        <span className="text-[10.5px] text-ink-soft">{reviewDate(review.createdAt)}</span>
      </div>
      {metrics.length > 0 ? (
        <p className="mt-1 text-[11px] text-ink-soft">{metrics.join(" · ")}</p>
      ) : null}
      {review.occasion ? (
        <p className="mt-1 text-[11px] text-ink-soft">Occasion: {review.occasion}</p>
      ) : null}
      {review.text ? (
        <p className="mt-2 max-w-[68ch] whitespace-pre-line text-[13px] leading-relaxed">
          {review.text}
        </p>
      ) : null}
    </article>
  );
}
