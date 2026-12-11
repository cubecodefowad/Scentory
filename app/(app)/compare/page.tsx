"use client";

import Link from "next/link";
import { Plus, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AccordRibbon } from "@/components/AccordRibbon";
import { Bottle } from "@/components/Bottle";
import { EmptyState } from "@/components/EmptyState";
import { PickFragranceDialog } from "@/components/PickFragranceDialog";
import { wellStyle } from "@/lib/accords";
import { getFragrance, notesOf } from "@/lib/catalogue";
import { occasionFit, seasonFit, similarity } from "@/lib/engine";
import { useScentory } from "@/lib/store";
import type { Fragrance } from "@/lib/types";
import { releaseYear } from "@/lib/ui";

function comparison(a: Fragrance, b: Fragrance) {
  const sharedAccords = a.accords
    .filter((accord) => b.accords.some((entry) => entry.name === accord.name))
    .map((accord) => accord.name);
  const notesA = notesOf(a).map((note) => note.toLowerCase());
  const notesB = notesOf(b).map((note) => note.toLowerCase());
  const sharedNotes = notesA.filter((note) => notesB.includes(note));
  const divergent = a.accords
    .map((accord) => ({
      name: accord.name,
      delta:
        accord.weight -
        (b.accords.find((entry) => entry.name === accord.name)?.weight ?? 0),
    }))
    .concat(
      b.accords
        .filter((accord) => !a.accords.some((entry) => entry.name === accord.name))
        .map((accord) => ({ name: accord.name, delta: -accord.weight })),
    )
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));

  const seasonA = [...seasonFit(a)].sort((x, y) => y.fit - x.fit)[0];
  const seasonB = [...seasonFit(b)].sort((x, y) => y.fit - x.fit)[0];
  const occasionA = [...occasionFit(a)].sort((x, y) => y.fit - x.fit)[0];
  const occasionB = [...occasionFit(b)].sort((x, y) => y.fit - x.fit)[0];

  return {
    sharedAccords: sharedAccords.slice(0, 4),
    sharedNotes: sharedNotes.slice(0, 5),
    divergent: divergent.slice(0, 3),
    seasonA,
    seasonB,
    occasionA,
    occasionB,
    overlap: Math.round(similarity(a, b) * 100),
  };
}

export default function ComparePage() {
  const { collection } = useScentory();
  const [slots, setSlots] = useState<Array<string | null>>([null, null]);
  const [pickOpen, setPickOpen] = useState(false);

  useEffect(() => {
    const first = new URLSearchParams(window.location.search).get("a");
    if (first && getFragrance(first)) setSlots([first, null]);
  }, []);

  const chosen = slots
    .map((id) => (id ? getFragrance(id) : null))
    .filter((f): f is Fragrance => Boolean(f));

  const pairSummaries = useMemo(() => {
    const rows: { a: Fragrance; b: Fragrance; data: ReturnType<typeof comparison> }[] = [];
    for (let i = 0; i < chosen.length; i += 1) {
      for (let j = i + 1; j < chosen.length; j += 1) {
        rows.push({ a: chosen[i], b: chosen[j], data: comparison(chosen[i], chosen[j]) });
      }
    }
    return rows;
  }, [chosen]);

  function ownershipFor(id: string) {
    return collection.filter((item) => item.fragranceId === id);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Compare</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Compare fragrances
          </h1>
          <p className="mt-2 max-w-[56ch] text-[14px] leading-relaxed text-ink-soft">
            Catalogue facts side by side. Review data is not included.
          </p>
        </div>
        <div className="flex gap-2">
          {slots.length < 4 ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSlots([...slots, null])}>
              <Plus size={13} strokeWidth={1.8} /> Add column
            </button>
          ) : null}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setPickOpen(true)}>
            Choose fragrances
          </button>
        </div>
      </header>

      {chosen.length < 2 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="Choose two fragrances"
          body="Add catalogue records to compare notes, accords, family, derived seasons and your own bottle details."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setPickOpen(true)}>
              Choose fragrances
            </button>
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <div
              className="grid min-w-[560px] gap-3"
              style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}
            >
              {slots.map((id, index) => {
                const fragrance = id ? getFragrance(id) : null;
                return (
                  <div key={index} className="panel relative overflow-hidden">
                    {fragrance ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost absolute right-2 top-2 z-10 h-7 w-7 bg-surface px-0"
                          onClick={() =>
                            setSlots(slots.map((slot, i) => (i === index ? null : slot)))
                          }
                          aria-label={`Remove ${fragrance.name}`}
                        >
                          <X size={13} strokeWidth={1.8} />
                        </button>
                        <Link
                          href={`/fragrance/${fragrance.id}`}
                          className="well flex h-[150px] items-center justify-center border-b border-line"
                          style={wellStyle(fragrance.accords)}
                        >
                          <Bottle
                            accords={fragrance.accords}
                            className="h-[110px]"
                            label={`${fragrance.name} bottle illustration`}
                          />
                        </Link>
                        <div className="p-4">
                          <p className="label truncate">{fragrance.brand}</p>
                          <h2 className="text-[16px] font-semibold leading-snug tracking-[-0.02em]">
                            {fragrance.name}
                          </h2>
                          <p className="mt-0.5 text-[11.5px] text-ink-soft">
                            {fragrance.concentration} · {releaseYear(fragrance.year)}
                          </p>
                          <AccordRibbon accords={fragrance.accords} count={4} className="mt-2.5" />
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPickOpen(true)}
                        className="flex h-full min-h-[260px] w-full flex-col items-center justify-center gap-2 p-6 text-ink-soft transition-colors hover:bg-surface-2/50"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-line-strong">
                          <Plus size={15} strokeWidth={1.6} />
                        </span>
                        <span className="text-[12.5px]">Add a fragrance</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <section className="panel overflow-hidden">
            <div className="overflow-x-auto">
            <div className="min-w-[560px]">
            {[
              {
                label: "Family",
                render: (f: Fragrance) => f.family,
              },
              {
                label: "Concentration",
                render: (f: Fragrance) => f.concentration,
              },
              {
                label: "Released",
                render: (f: Fragrance) => releaseYear(f.year),
              },
              {
                label: "Perfumer",
                render: (f: Fragrance) => f.perfumer ?? "Not listed",
              },
              {
                label: "Cut",
                render: (f: Fragrance) => f.gender,
              },
              {
                label: "Top notes",
                render: (f: Fragrance) => f.notes.top.join(", "),
              },
              {
                label: "Heart notes",
                render: (f: Fragrance) => f.notes.heart.join(", "),
              },
              {
                label: "Base notes",
                render: (f: Fragrance) => f.notes.base.join(", "),
              },
              {
                label: "Strongest season",
                render: (f: Fragrance) => {
                  const best = [...seasonFit(f)].sort((a, b) => b.fit - a.fit)[0];
                  return `${best.season} · ${Math.round(best.fit * 100)}%`;
                },
              },
              {
                label: "Strongest occasion",
                render: (f: Fragrance) => {
                  const best = [...occasionFit(f)].sort((a, b) => b.fit - a.fit)[0];
                  return `${best.occasion} · ${Math.round(best.fit * 100)}%`;
                },
              },
              {
                label: "Your bottle",
                render: (f: Fragrance) => {
                  const records = ownershipFor(f.id);
                  if (records.length === 0) return "Not owned";
                  return records
                    .map(
                      (record) =>
                        `${record.bottleSize ? `${record.bottleSize} ml` : "Size not set"} · ${record.status}${
                          record.price !== null
                            ? ` · ${record.currency} ${record.price.toLocaleString("en-US")}`
                            : ""
                        }`,
                    )
                    .join(" · ");
                },
              },
              {
                label: "Your rating",
                render: (f: Fragrance) => {
                  const records = ownershipFor(f.id);
                  const rated = records.filter((record) => record.rating !== null);
                  return rated.length
                    ? rated.map((record) => `${record.rating}/5`).join(" · ")
                    : "—";
                },
              },
            ].map((row, index) => (
              <div
                key={row.label}
                className={`grid items-start gap-3 px-4 py-3 ${index > 0 ? "border-t border-line" : ""}`}
                style={{ gridTemplateColumns: `170px repeat(${slots.length}, minmax(0, 1fr))` }}
              >
                <p className="label pt-0.5">{row.label}</p>
                {slots.map((id, i) => (
                  <p key={i} className="text-[12.5px] leading-relaxed">
                    {id && getFragrance(id) ? row.render(getFragrance(id) as Fragrance) : "—"}
                  </p>
                ))}
              </div>
            ))}
            </div>
            </div>
          </section>

          {pairSummaries.map(({ a, b, data }) => (
            <section key={`${a.id}-${b.id}`} className="panel p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[18px] font-semibold tracking-[-0.02em]">
                  {a.name} <span className="font-normal text-ink-soft">and</span> {b.name}
                </h2>
                <span className="num text-[12px] text-ink-soft">
                  {data.overlap}% accord overlap
                </span>
              </div>
              <div className="mt-4 grid gap-5 sm:grid-cols-3">
                <div>
                  <p className="label mb-1.5">They share</p>
                  <p className="text-[12.5px] leading-relaxed">
                    {data.sharedAccords.length > 0
                      ? `${data.sharedAccords.join(", ")} accords.`
                      : "No accords in common."}
                    {data.sharedNotes.length > 0
                      ? ` Shared notes: ${data.sharedNotes.join(", ")}.`
                      : " No shared notes."}
                  </p>
                </div>
                <div>
                  <p className="label mb-1.5">Where they split</p>
                  <p className="text-[12.5px] leading-relaxed">
                    {data.divergent
                      .map(
                        (row) =>
                          `${row.delta > 0 ? a.name : b.name} carries more ${row.name.toLowerCase()} (${Math.abs(row.delta)} points)`,
                      )
                      .join("; ")}
                    .
                  </p>
                </div>
                <div>
                  <p className="label mb-1.5">Summary</p>
                  <p className="text-[12.5px] leading-relaxed">
                    {a.name} reads {data.seasonA.season} / {data.occasionA.occasion}; {b.name}{" "}
                    reads {data.seasonB.season} / {data.occasionB.occasion}. These come from
                    catalogue tags where present, otherwise from accords. They are not tested
                    performance.
                  </p>
                </div>
              </div>
              <p className="mt-4 border-t border-line pt-3 text-[11.5px] leading-relaxed text-ink-soft">
                Community opinion is not compared here, because no review data is connected.
              </p>
            </section>
          ))}
        </>
      )}

      <PickFragranceDialog
        open={pickOpen}
        onClose={() => setPickOpen(false)}
        title="Add to comparison"
        eyebrow="Up to four fragrances"
        actionLabel="Add column"
        excludeIds={chosen.map((f) => f.id)}
        onPick={(fragrance) => {
          setSlots((current) => {
            const next = [...current];
            const empty = next.findIndex((slot) => slot === null);
            if (empty >= 0) next[empty] = fragrance.id;
            else if (next.length < 4) next.push(fragrance.id);
            return next;
          });
        }}
      />
    </div>
  );
}
