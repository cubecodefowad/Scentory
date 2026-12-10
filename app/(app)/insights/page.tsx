"use client";

import Link from "next/link";
import { ArrowUpRight, Compass, Library, PieChart } from "lucide-react";
import { useMemo } from "react";
import { AccordRibbon } from "@/components/AccordRibbon";
import { EmptyState } from "@/components/EmptyState";
import { SectionHeader } from "@/components/SectionHeader";
import { getFragrance } from "@/lib/catalogue";
import { analyseCollection, spendingSummary, usageInsights } from "@/lib/insights";
import { useScentory } from "@/lib/store";
import { money, pct } from "@/lib/ui";

export default function InsightsPage() {
  const { collection, journal, prefs } = useScentory();
  const analysis = useMemo(() => analyseCollection(collection), [collection]);
  const spending = useMemo(() => spendingSummary(collection), [collection]);
  const usage = useMemo(() => usageInsights(journal, collection), [journal, collection]);

  if (collection.length === 0) {
    return (
      <div className="space-y-6">
        <header>
          <p className="label">Insights</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Collection insights
          </h1>
        </header>
        <EmptyState
          icon={PieChart}
          title="Insights need a collection"
          body="Add two or three bottles and Scentory can show what you cover well, where your profiles overlap, and which categories are missing. It will never suggest you must buy more."
          action={
            <Link href="/collection" className="btn btn-primary btn-sm">
              Add a bottle
            </Link>
          }
        />
      </div>
    );
  }

  const maxCoverage = Math.max(1, ...analysis.coverage.map((bucket) => bucket.count));
  const spendTotal = spending.totals.reduce((sum, row) => sum + row.total, 0);

  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Insights</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Collection insights
          </h1>
          <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
            Categories come from catalogue accords and families. This is not a prompt to buy.
          </p>
        </div>
        <Link href="/collection" className="btn btn-outline btn-sm">
          <Library size={13} strokeWidth={1.8} /> Manage collection
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Scents in rotation", value: String(analysis.activeIds.length) },
          { label: "Strong categories", value: String(analysis.strengths.length) },
          { label: "Open categories", value: String(analysis.gaps.length) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4">
            <p className="label">{stat.label}</p>
            <p className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          <section>
            <SectionHeader title="Coverage">
              A bottle can count in more than one category. Coverage is not a score.
            </SectionHeader>
            <div className="panel divide-y divide-line">
              {analysis.coverage.map((bucket) => (
                <div key={bucket.key} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[13.5px]">{bucket.label}</p>
                      <p className="text-[11.5px] text-ink-soft">{bucket.description}</p>
                    </div>
                    <span className="num shrink-0 text-[12px] text-ink-soft">
                      {bucket.count}
                    </span>
                  </div>
                  <div className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent/70"
                      style={pct((bucket.count / maxCoverage) * 100)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {analysis.gaps.length > 0 ? (
            <section>
              <SectionHeader title="Not covered">
                Filling a gap is optional. A small collection can be complete.
              </SectionHeader>
              <div className="space-y-2.5">
                {analysis.gaps.slice(0, 4).map((gap) => {
                  const suggestions = analysis.suggestions.filter(
                    (suggestion) => suggestion.bucket === gap.label,
                  );
                  return (
                    <div
                      key={gap.key}
                      className="rounded-2xl border border-line bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[13.5px]">{gap.label}</p>
                          <p className="text-[11.5px] text-ink-soft">{gap.description}</p>
                        </div>
                        <Link
                          href={`/consultant?q=${encodeURIComponent(`Show me a ${gap.label.toLowerCase()} fragrance`)}`}
                          className="link text-[12px]"
                        >
                          Ask the consultant
                        </Link>
                      </div>
                      {suggestions.length > 0 ? (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {suggestions.map((suggestion) => {
                            const fragrance = getFragrance(suggestion.fragranceId);
                            if (!fragrance) return null;
                            return (
                              <Link
                                key={suggestion.fragranceId}
                                href={`/fragrance/${fragrance.id}`}
                                className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 transition-colors hover:border-accent/50 hover:bg-surface-2/50"
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-[12.5px]">
                                    {fragrance.name}
                                  </span>
                                  <span className="block truncate text-[11px] text-ink-soft">
                                    {fragrance.brand}
                                  </span>
                                </span>
                                <AccordRibbon
                                  accords={fragrance.accords}
                                  count={3}
                                  className="w-[40px] shrink-0"
                                />
                              </Link>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            <section>
              <SectionHeader eyebrow="Open categories" title="Every category is covered">
                Nothing is missing from the eight categories Scentory derives. That is a complete
                collection, not a prompt to buy.
              </SectionHeader>
              <div className="rounded-2xl border border-line bg-surface-2/40 p-5 text-[12.5px] leading-relaxed text-ink-soft">
                Coverage is derived from accords and is not a quality score. A smaller shelf can
                cover every category just as well as a larger one.
              </div>
            </section>
          )}

          <section>
            <SectionHeader title="Similar bottles">
              Pairs above 86% accord overlap. Similar bottles are not a mistake.
            </SectionHeader>
            {analysis.pairs.length === 0 ? (
              <p className="rounded-2xl border border-line bg-surface-2/40 p-4 text-[12.5px] text-ink-soft">
                No close duplicates found among your bottles.
              </p>
            ) : (
              <ul className="space-y-2">
                {analysis.pairs.map((pair) => {
                  const a = getFragrance(pair.a);
                  const b = getFragrance(pair.b);
                  if (!a || !b) return null;
                  return (
                    <li
                      key={`${pair.a}-${pair.b}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4"
                    >
                      <div>
                        <p className="text-[13px]">
                          {a.name} <span className="text-ink-soft">and</span> {b.name}
                        </p>
                        <p className="text-[11.5px] text-ink-soft">
                          {a.brand} · {b.brand}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="num text-[12px] text-accent">{pair.score}% overlap</span>
                        <Link
                          href={`/compare?a=${a.id}`}
                          className="link text-[12px]"
                        >
                          Compare
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="panel p-5">
            <p className="label">Spending</p>
            <p className="num mt-2 text-[24px] font-semibold leading-none tracking-[-0.02em]">
              {money(spendTotal, prefs.currency)}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-ink-soft">
              From {spending.priced} priced {spending.priced === 1 ? "record" : "records"}.{" "}
              {spending.unpriced > 0
                ? `${spending.unpriced} without a price are excluded.`
                : "Every record has a price."}
            </p>
            {spending.byBrand.length > 0 ? (
              <div className="mt-4 space-y-2 border-t border-line pt-3">
                {spending.byBrand.slice(0, 5).map((row) => (
                  <div key={row.brand}>
                    <div className="flex justify-between text-[11.5px]">
                      <span className="text-ink-soft">{row.brand}</span>
                      <span className="num">{money(row.total, prefs.currency)}</span>
                    </div>
                    <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full rounded-full bg-accent/60"
                        style={pct((row.total / (spending.byBrand[0]?.total || 1)) * 100)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <section className="panel p-5">
            <p className="label">Wear behaviour</p>
            {usage.totalEntries === 0 ? (
              <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
                No journal entries yet. Wear counts stay private and local.
              </p>
            ) : (
              <>
                <div className="mt-3 space-y-1.5 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-ink-soft">Entries</span>
                    <span className="num">{usage.totalEntries}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-soft">Wears recorded</span>
                    <span className="num">{usage.totalWears}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-soft">Unworn, last 30 days</span>
                    <span className="num">{usage.notRecentlyWorn.length}</span>
                  </div>
                </div>
                {usage.mostWorn[0] ? (
                  <p className="mt-3 border-t border-line pt-3 text-[12px]">
                    Most worn:{" "}
                    <span className="text-ink">
                      {getFragrance(usage.mostWorn[0].fragranceId)?.name ?? "—"}
                    </span>{" "}
                    <span className="num text-ink-soft">×{usage.mostWorn[0].count}</span>
                  </p>
                ) : null}
              </>
            )}
            <Link href="/journal" className="link mt-3 inline-block text-[12px]">
              Open journal
            </Link>
          </section>

          <section className="rounded-2xl border border-line bg-surface-2/50 p-5">
            <p className="label flex items-center gap-1.5">
              <Compass size={11} strokeWidth={1.7} /> Method
            </p>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
              Categories come from accords: fresh, office-safe, evening, summer, winter, floral,
              woody, smoky. Overlap compares accord weights and shared notes.
            </p>
            <Link href="/profile#method" className="link mt-3 inline-flex items-center gap-1 text-[12px]">
              Full method
              <ArrowUpRight size={12} strokeWidth={1.8} />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
