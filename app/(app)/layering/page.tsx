"use client";

import { Layers, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AccordRibbon } from "@/components/AccordRibbon";
import { Bottle } from "@/components/Bottle";
import { EmptyState } from "@/components/EmptyState";
import { FragrancePicker } from "@/components/FragrancePicker";
import { SectionHeader } from "@/components/SectionHeader";
import { wellStyle } from "@/lib/accords";
import { getFragrance, notesOf } from "@/lib/catalogue";
import { useScentory } from "@/lib/store";
import type { Fragrance } from "@/lib/types";

type Reading = {
  shared: string[];
  complementary: string[];
  conflicts: string[];
  order: [string, string];
  first: Fragrance;
  second: Fragrance;
  ratio: string;
  confidence: "Low" | "Moderate" | "High";
  direction: string;
  occasions: string;
};

function analyse(a: Fragrance, b: Fragrance): Reading {
  const notesA = notesOf(a);
  const notesB = notesOf(b);
  const shared = notesA.filter((note) =>
    notesB.map((entry) => entry.toLowerCase()).includes(note.toLowerCase()),
  );
  const uniqueA = notesA.filter((note) => !shared.includes(note));
  const uniqueB = notesB.filter((note) => !shared.includes(note));

  const sweetA = a.accords.find((accord) => accord.name === "Sweet")?.weight ?? 0;
  const sweetB = b.accords.find((accord) => accord.name === "Sweet")?.weight ?? 0;
  const freshA = a.accords.find((accord) => accord.name === "Fresh")?.weight ?? 0;
  const freshB = b.accords.find((accord) => accord.name === "Fresh")?.weight ?? 0;
  const smokeA = a.accords.find((accord) => accord.name === "Smoky")?.weight ?? 0;
  const smokeB = b.accords.find((accord) => accord.name === "Smoky")?.weight ?? 0;

  const conflicts: string[] = [];
  if (sweetA >= 65 && sweetB >= 65) conflicts.push("Both carry a strong sweet base; the drydown may turn heavy.");
  if (freshA >= 65 && freshB >= 65) conflicts.push("Both are fresh at the top; the pairing may blur rather than layer.");
  if (smokeA >= 70 && smokeB >= 70) conflicts.push("Two dense smoky profiles can mask each other.");
  const dense = (fragrance: Fragrance) =>
    Math.max(
      0,
      ...fragrance.accords
        .filter((accord) =>
          ["Amber", "Incense", "Tobacco", "Leather", "Oud", "Resinous", "Patchouli"].includes(
            accord.name,
          ),
        )
        .map((accord) => accord.weight),
    );
  if (dense(a) >= 70 && dense(b) >= 70) {
    conflicts.push("Both are dense resinous profiles; the result may read heavy rather than layered.");
  }
  if (shared.length > 4) conflicts.push("They share many notes, so the result may read as one scent with extra volume.");

  const strengthA = a.accords.reduce((sum, accord) => sum + accord.weight, 0);
  const strengthB = b.accords.reduce((sum, accord) => sum + accord.weight, 0);
  const denser = strengthA >= strengthB ? a : b;
  const brighter = denser.id === a.id ? b : a;

  const ratio =
    Math.abs(strengthA - strengthB) > 120
      ? `Start with 2 sprays of ${denser.name} and 1 of ${brighter.name}.`
      : `Start with 1 spray of each, ${denser.name} first.`;

  const confidence: Reading["confidence"] =
    conflicts.length >= 2 ? "Low" : conflicts.length === 1 ? "Moderate" : "High";

  const sharedAccords = a.accords
    .filter((accord) => b.accords.some((entry) => entry.name === accord.name))
    .map((accord) => accord.name);

  return {
    shared,
    complementary: [
      ...uniqueA.slice(0, 2).map((note) => `${note} from ${a.name}`),
      ...uniqueB.slice(0, 2).map((note) => `${note} from ${b.name}`),
    ],
    conflicts,
    order: [denser.name, brighter.name],
    first: denser,
    second: brighter,
    ratio,
    confidence,
    direction: `Expect ${sharedAccords.slice(0, 2).join(" and ").toLowerCase() || "a mixed"} at the centre, with ${uniqueA[0]?.toLowerCase() ?? a.family.toLowerCase()} from ${a.name} and ${uniqueB[0]?.toLowerCase() ?? b.family.toLowerCase()} from ${b.name}.`,
    occasions:
      sweetA + sweetB > 120
        ? "Cooler evenings; keep the spray count low in heat."
        : "Daytime through early evening, depending on the weather.",
  };
}

export default function LayeringPage() {
  const { ownedIds, collection } = useScentory();
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);

  useEffect(() => {
    const first = new URLSearchParams(window.location.search).get("a");
    if (first && getFragrance(first)) setA(first);
    const own = collection[0]?.fragranceId;
    if (!first && own) setA(own);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fragranceA = a ? getFragrance(a) : null;
  const fragranceB = b ? getFragrance(b) : null;
  const reading = useMemo(
    () => (fragranceA && fragranceB ? analyse(fragranceA, fragranceB) : null),
    [fragranceA, fragranceB],
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="label">Layering</p>
        <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
          Layer two fragrances
        </h1>
        <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
          Scentory compares listed notes and accords. The result is a suggestion, not a verified
          outcome.
        </p>
      </header>

      <section className="panel grid gap-0 overflow-hidden sm:grid-cols-[1fr_auto_1fr]">
        {[
          { fragrance: fragranceA, value: a, set: setA, other: b, label: "First" },
          { fragrance: fragranceB, value: b, set: setB, other: a, label: "Second" },
        ].map((slot, index) => (
          <div key={slot.label} className="contents">
            {index === 1 ? (
              <div className="flex items-center justify-center border-y border-line p-4 sm:border-x sm:border-y-0">
                <span className="display flex h-10 w-10 items-center justify-center rounded-full border border-line text-[16px] text-accent">
                  +
                </span>
              </div>
            ) : null}
            <div className="p-5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="label">{slot.label}</p>
                {slot.fragrance ? (
                  <button
                    type="button"
                    className="link text-[11px]"
                    onClick={() => slot.set(null)}
                  >
                    Change
                  </button>
                ) : null}
              </div>
              {slot.fragrance ? null : (
                <FragrancePicker
                  id={`layer-${index}`}
                  value={slot.value}
                  onChange={(id) => slot.set(id || null)}
                  excludeIds={slot.other ? [slot.other] : []}
                  placeholder="Choose a fragrance"
                />
              )}
              {slot.fragrance ? (
                <div className="mt-4 flex gap-4">
                  <div
                    className="well flex h-[112px] w-[86px] shrink-0 items-center justify-center rounded-lg border border-line"
                    style={wellStyle(slot.fragrance.accords)}
                  >
                    <Bottle
                      accords={slot.fragrance.accords}
                      className="h-[92px]"
                      label={`${slot.fragrance.name} bottle illustration`}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="label truncate">{slot.fragrance.brand}</p>
                    <p className="display text-[19px] leading-tight">{slot.fragrance.name}</p>
                    <p className="text-[11.5px] text-ink-soft">{slot.fragrance.family}</p>
                    <AccordRibbon
                      accords={slot.fragrance.accords}
                      count={4}
                      className="mt-2"
                    />
                    <p className="mt-2 line-clamp-2 text-[11px] text-ink-soft">
                      {notesOf(slot.fragrance).slice(0, 6).join(" · ")}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </section>

      {!reading ? (
        <EmptyState
          icon={Layers}
          title="Pick two fragrances"
          body="Choose two catalogue entries. If one is already yours, start there."
          action={
            ownedIds.length === 0 ? (
              <span className="text-[12px] text-ink-soft">
                You have no bottles recorded yet. Any catalogue entry works for a first reading.
              </span>
            ) : undefined
          }
        />
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Shared notes", value: String(reading.shared.length) },
              { label: "Points of clash", value: String(reading.conflicts.length) },
              { label: "Direction confidence", value: reading.confidence },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4">
                <p className="label">{stat.label}</p>
                <p className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em]">{stat.value}</p>
              </div>
            ))}
          </section>

          <section>
            <SectionHeader title="What to expect" />
            <div className="panel grid gap-6 p-6 lg:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <p className="label mb-1.5">Shared notes</p>
                  <p className="text-[13px] leading-relaxed">
                    {reading.shared.length > 0
                      ? reading.shared.join(", ")
                      : "None in common — the two profiles will sit apart."}
                  </p>
                </div>
                <div>
                  <p className="label mb-1.5">Complementary</p>
                  <ul className="space-y-1 text-[13px] leading-relaxed">
                    {reading.complementary.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="label mb-1.5">Potential conflicts</p>
                  {reading.conflicts.length > 0 ? (
                    <ul className="space-y-1 text-[13px] leading-relaxed text-ink-soft">
                      {reading.conflicts.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-ink-soft">
                      No structural clash found in the listed accords.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4 border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <div>
                  <p className="label mb-1.5">Overall direction</p>
                  <p className="text-[13px] leading-relaxed">{reading.direction}</p>
                </div>
                <div>
                  <p className="label mb-1.5">Application order</p>
                  <p className="text-[13px] leading-relaxed">
                    {reading.order[0]} first, then {reading.order[1]}. The denser composition
                    goes underneath.
                  </p>
                </div>
                <div>
                  <p className="label mb-1.5">Starting ratio</p>
                  <p className="text-[13px] leading-relaxed">{reading.ratio}</p>
                </div>
                <div>
                  <p className="label mb-1.5">Where it may work</p>
                  <p className="text-[13px] leading-relaxed">{reading.occasions}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setA(b);
                    setB(a);
                  }}
                >
                  <RefreshCw size={12} strokeWidth={1.7} /> Swap order
                </button>
              </div>
            </div>
          </section>

          <p className="rounded-2xl border border-line bg-surface-2/40 p-4 text-[12px] leading-relaxed text-ink-soft">
            Layering changes how a fragrance smells on skin. Test on a small area first, and do
            not treat any ratio as a rule. Scentory never claims a verified combination outcome.
          </p>
        </>
      )}
    </div>
  );
}
