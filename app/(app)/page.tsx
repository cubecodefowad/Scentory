"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Library,
  NotebookPen,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ConsultantPrompt } from "@/components/ConsultantPrompt";
import { FragranceCard } from "@/components/FragranceCard";
import { AccordRibbon } from "@/components/AccordRibbon";
import { SectionHeader } from "@/components/SectionHeader";
import { EmptyState } from "@/components/EmptyState";
import { WeatherStrip } from "@/components/WeatherStrip";
import { CATALOGUE, getFragrance, notesOf } from "@/lib/catalogue";
import { recommend } from "@/lib/engine";
import { analyseCollection, usageInsights } from "@/lib/insights";
import { useScentory } from "@/lib/store";
import type { Requirements } from "@/lib/types";
import { dateLabel, money, shortDate } from "@/lib/ui";

const CURATED = ["amouage-interlude-man", "le-labo-santal-33", "diptyque-philosykos"];

function seasonForMonth(month: number): string {
  if (month === 11 || month === 0 || month === 1) return "winter";
  if (month <= 4) return "spring";
  if (month <= 7) return "summer";
  return "autumn";
}

export default function HomePage() {
  const store = useScentory();
  const { prefs, collection, wishlist, journal, recent, profile, ownedIds, onboarded } = store;
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const season = seasonForMonth(new Date().getMonth());

  const picks = useMemo(() => {
    const hasProfile =
      prefs.families.length > 0 || prefs.notes.length > 0 || prefs.accords.length > 0;
    if (!hasProfile) {
      const curated = CURATED.map((id) => getFragrance(id)).filter(Boolean);
      return curated.length === CURATED.length ? curated : CATALOGUE.slice(0, 3);
    }
    const requirements: Requirements = {
      intent: "recommendation",
      raw: `season:${season}`,
      notes: [],
      accords: [],
      families: [],
      brands: [],
      excludeNotes: [],
      excludeAccords: [],
      excludeFamilies: [],
      excludeBrands: [],
      seasons: [season],
      occasions: [],
      budget: null,
      currency: null,
      gender: null,
      concentration: null,
      houseTypes: [],
      similarTo: null,
      avoidSweet: false,
      unmatched: [],
    };
    return recommend(requirements, {
      prefs,
      personalisation: prefs.personalisation,
      ownedIds,
      limit: 3,
    }).items.map((item) => item.fragrance);
  }, [prefs, ownedIds, season]);

  const analysis = useMemo(() => analyseCollection(collection), [collection]);
  const usage = useMemo(() => usageInsights(journal, collection), [journal, collection]);
  const recentFragrances = recent.map((id) => getFragrance(id)).filter(Boolean).slice(0, 3);
  const gap = analysis.gaps[0];

  const familyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of collection) {
      const fragrance = getFragrance(item.fragranceId);
      if (!fragrance) continue;
      counts.set(fragrance.family, (counts.get(fragrance.family) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [collection]);

  const spend = collection.reduce((sum, item) => sum + (item.price ?? 0), 0);
  const mostWorn = usage.mostWorn[0] ? getFragrance(usage.mostWorn[0].fragranceId) : null;

  return (
    <div className="space-y-9">
      <header>
        <p className="label">{mounted ? dateLabel(new Date().toISOString()) : "Today"}</p>
        <h1 className="mt-2 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
          Welcome{profile.name ? `, ${profile.name}` : ""}.
        </h1>
        <p className="mt-2 max-w-[54ch] text-[14px] leading-relaxed text-ink-soft">
          Describe a fragrance. Scentory answers from the catalogue and shows which notes and
          accords match.
        </p>
      </header>

      <ConsultantPrompt />

      {!onboarded ? (
        <section className="panel flex flex-wrap items-center justify-between gap-5 p-5">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Set up your preferences</h2>
            <p className="mt-1 max-w-[48ch] text-[13px] leading-relaxed text-ink-soft">
              Choose notes and families you like, and any you want to avoid. You can change
              this later.
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-ghost btn-sm" onClick={() => store.completeOnboarding()}>
              Skip
            </button>
            <Link href="/onboarding" className="btn btn-primary btn-sm">
              Start
              <ArrowRight size={13} strokeWidth={1.8} />
            </Link>
          </div>
        </section>
      ) : null}

      <WeatherStrip />

      <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_318px]">
        <div className="space-y-9">
          <section>
            <SectionHeader
              eyebrow={prefs.families.length || prefs.notes.length ? "Picks for your profile" : "Catalogue picks"}
              title={`For ${season}`}
              action={{ label: "Browse all", href: "/discover" }}
            >
              {prefs.families.length || prefs.notes.length
                ? "Ranked by notes, accords and family from the preferences you saved."
                : "A cross-section of the catalogue. Set preferences for a personal ranking."}
            </SectionHeader>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {picks.map((fragrance) =>
                fragrance ? <FragranceCard key={fragrance.id} fragrance={fragrance} /> : null,
              )}
            </div>
          </section>

          {gap ? (
            <section>
              <SectionHeader
                eyebrow="Collection gap"
                title={`You have no ${gap.label.toLowerCase()}`}
                action={{ label: "All insights", href: "/insights" }}
              >
                {gap.description}
              </SectionHeader>
              <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="flex items-center gap-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-ink-soft">
                    <Library size={17} strokeWidth={1.7} />
                  </span>
                  <div>
                    <p className="text-[13.5px]">
                      {analysis.activeIds.length} distinct scents in rotation ·{" "}
                      {analysis.strengths.length} strong categories
                    </p>
                    <p className="mt-1 text-[12px] text-ink-soft">
                      A gap is not a problem. Add more only if you want to.
                    </p>
                  </div>
                </div>
                <Link
                  href={`/consultant?q=${encodeURIComponent(`Show me a ${gap.label.toLowerCase()} fragrance`)}`}
                  className="btn btn-outline btn-sm"
                >
                  Explore {gap.label.toLowerCase()}
                  <ArrowUpRight size={13} strokeWidth={1.8} />
                </Link>
              </div>
            </section>
          ) : null}

          {recentFragrances.length > 0 ? (
            <section>
              <SectionHeader title="Recently viewed" />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recentFragrances.map((fragrance) =>
                  fragrance ? <FragranceCard key={fragrance.id} fragrance={fragrance} /> : null,
                )}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="label">Your shelf</p>
              <Link href="/collection" className="link text-[12px]">
                Open
              </Link>
            </div>
            <p className="num mt-2 text-[30px] font-semibold leading-none tracking-[-0.02em]">
              {collection.length}
              <span className="ml-2 font-sans text-[12px] tracking-normal text-ink-soft">
                {collection.length === 1 ? "bottle" : "bottles"}
              </span>
            </p>
            {collection.length === 0 ? (
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">
                Nothing recorded yet. Add what you own, and recommendations will stop suggesting
                it.
              </p>
            ) : (
              <>
                <div className="mt-4 space-y-2">
                  {familyCounts.map(([family, count]) => (
                    <div key={family} className="flex items-center justify-between text-[12.5px]">
                      <span className="text-ink-soft">{family}</span>
                      <span className="num">{count}</span>
                    </div>
                  ))}
                </div>
                {spend > 0 ? (
                  <p className="mt-4 border-t border-line pt-3 text-[11.5px] text-ink-soft">
                    Recorded spend {money(spend, prefs.currency)} · your own entries
                  </p>
                ) : null}
              </>
            )}
            <Link href="/collection" className="btn btn-outline btn-sm mt-4 w-full">
              {collection.length === 0 ? "Add a bottle" : "Manage collection"}
            </Link>
          </section>

          <section className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="label">Wishlist</p>
              <Link href="/wishlist" className="link text-[12px]">
                All
              </Link>
            </div>
            {wishlist.length === 0 ? (
              <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">
                Nothing saved. Save a fragrance from any card to hold it here.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {wishlist.slice(0, 3).map((item) => {
                  const fragrance = getFragrance(item.fragranceId);
                  if (!fragrance) return null;
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/fragrance/${fragrance.id}`}
                        className="group flex items-center justify-between gap-2"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] group-hover:text-accent">
                            {fragrance.name}
                          </span>
                          <span className="block truncate text-[11.5px] text-ink-soft">
                            {fragrance.brand}
                          </span>
                        </span>
                        <AccordRibbon
                          accords={fragrance.accords}
                          count={3}
                          className="w-[46px] shrink-0"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {wishlist.length === 0 ? (
              <Link href="/discover" className="btn btn-ghost btn-sm mt-3 w-full">
                <Bookmark size={13} strokeWidth={1.7} /> Discover fragrances
              </Link>
            ) : null}
          </section>

          <section className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="label">Journal</p>
              <Link href="/journal" className="link text-[12px]">
                All
              </Link>
            </div>
            {journal.length === 0 ? (
              <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">
                Record what you wear. Scentory will show what sits unused and which occasions
                you keep reaching for.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {journal.slice(0, 3).map((entry) => {
                  const names = entry.items
                    .map((item) => getFragrance(item.fragranceId)?.name)
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <li key={entry.id} className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px]">{names || "Entry"}</span>
                        <span className="block text-[11.5px] text-ink-soft">
                          {shortDate(entry.date)}
                          {entry.occasion ? ` · ${entry.occasion}` : ""}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link href="/journal" className="btn btn-outline btn-sm mt-4 w-full">
              <NotebookPen size={13} strokeWidth={1.7} />
              {journal.length === 0 ? "Log today" : "Open journal"}
            </Link>
          </section>

          {mostWorn ? (
            <section className="panel-quiet p-5">
              <p className="label">Most worn</p>
              <p className="mt-2 text-[15px] font-medium leading-snug">{mostWorn.name}</p>
              <p className="text-[11.5px] text-ink-soft">
                {usage.mostWorn[0].count} {usage.mostWorn[0].count === 1 ? "wear" : "wears"} ·{" "}
                {mostWorn.brand}
              </p>
              <Link href="/insights" className="link mt-3 inline-block text-[12px]">
                Usage insights
              </Link>
            </section>
          ) : null}

          <section className="rounded-2xl border border-line bg-surface-2/50 p-5">
            <p className="label flex items-center gap-1.5">
              <Sparkles size={12} strokeWidth={1.8} /> How answers are made
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
              Notes, accords, family and year come from the catalogue. Ranking runs in code.
              Text is written from those records. No invented bottles, prices or reviews.
            </p>
            <Link href="/profile#method" className="link mt-3 inline-block text-[12px]">
              Read the method
            </Link>
          </section>
        </aside>
      </div>

      {picks.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No fragrance passes these filters"
          body="Your saved exclusions remove every candidate. Open your profile and remove one exclusion, or ask the consultant with a narrower request."
          action={
            <Link href="/profile" className="btn btn-outline btn-sm">
              Review exclusions
            </Link>
          }
        />
      ) : null}
    </div>
  );
}
