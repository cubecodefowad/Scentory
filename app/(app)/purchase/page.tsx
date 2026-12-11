"use client";

import Link from "next/link";
import { AlertCircle, ArrowUpRight, Check, Scale, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { FragrancePicker } from "@/components/FragrancePicker";
import { AccordRibbon } from "@/components/AccordRibbon";
import { getFragrance } from "@/lib/catalogue";
import { emptyRequirements, scoreFragrance, similarity } from "@/lib/engine";
import { analyseCollection, bucketMatch, profileMatches } from "@/lib/insights";
import { useScentory } from "@/lib/store";
import { priceView } from "@/lib/pricing";
import { money, pricePerMl, releaseYear } from "@/lib/ui";

export default function PurchasePage() {
  const { prefs, collection, wishlist } = useScentory();
  const [id, setId] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [size, setSize] = useState("");
  const [retailer, setRetailer] = useState("");
  const [context, setContext] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fragrance = params.get("fragrance");
    if (fragrance && getFragrance(fragrance)) setId(fragrance);
    const initialPrice = params.get("price");
    if (initialPrice) setPrice(initialPrice);
  }, []);

  const fragrance = id ? getFragrance(id) : null;

  const analysis = useMemo(() => {
    if (!fragrance) return null;
    const empty = emptyRequirements();
    const profileScore = scoreFragrance(fragrance, empty, prefs).score;
    const similarOwned = collection
      .map((record) => {
        const owned = getFragrance(record.fragranceId);
        if (!owned) return null;
        return {
          record,
          fragrance: owned,
          overlap: Math.round(similarity(fragrance, owned) * 100),
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .filter((row) => row.overlap >= 80)
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 3);

    const collectionAnalysis = analyseCollection(collection);
    const gap = collectionAnalysis.gaps.find((bucket) => bucketMatch(fragrance.id, bucket.key));
    const wish = wishlist.find((item) => item.fragranceId === fragrance.id);
    const owned = collection.some((record) => record.fragranceId === fragrance.id);
    const overlapsWithOwned = similarOwned.some((row) => row.overlap >= 88);
    const priceValue = price.trim() ? Number(price) : null;
    const sizeValue = size.trim() ? Number(size) : null;
    const perMl = pricePerMl(priceValue, sizeValue);
    const aboveTarget = Boolean(
      wish?.targetPrice && priceValue !== null && priceValue > wish.targetPrice,
    );

    const verdict: "Buy" | "Wait" | "Skip" = overlapsWithOwned
      ? "Skip"
      : owned
        ? "Skip"
        : profileScore < 40
          ? "Skip"
          : gap && profileScore >= 55
            ? "Buy"
            : "Wait";

    const advantages: string[] = [];
    const drawbacks: string[] = [];

    if (gap) advantages.push(`Fills an open category: ${gap.label.toLowerCase()}.`);
    const matches = profileMatches(fragrance.id, prefs);
    if (matches.length > 0) advantages.push(`Meets your saved taste: ${matches.join(", ")}.`);
    if (wish) advantages.push("Already on your wishlist, so it has passed your own filter.");
    if (!owned && similarOwned.length === 0) advantages.push("No close equivalent in your collection.");
    const ownedFamilies = new Set(
      collection
        .map((record) => getFragrance(record.fragranceId)?.family)
        .filter(Boolean) as string[],
    );
    if (ownedFamilies.has(fragrance.family) && !gap) {
      advantages.push(`Its ${fragrance.family} family already sits on your shelf.`);
    }

    if (similarOwned.length > 0) {
      drawbacks.push(
        `Close to what you own: ${similarOwned
          .map((row) => `${row.fragrance.name} (${row.overlap}%)`)
          .join(", ")}.`,
      );
    }
    if (owned) drawbacks.push("This fragrance is already recorded in your collection.");
    if (aboveTarget && wish?.targetPrice) {
      drawbacks.push(
        `Above your target of ${money(wish.targetPrice, wish.currency)} for this bottle.`,
      );
    }
    if (profileScore < 55) {
      drawbacks.push(
        `Profile fit is ${profileScore}%. It is not clearly aligned with the taste you saved.`,
      );
    }
    if (priceValue === null) {
      drawbacks.push("No price entered, so value for money cannot be assessed.");
    }

    return {
      profileScore,
      similarOwned,
      gap,
      wish,
      owned,
      perMl,
      verdict,
      advantages,
      drawbacks,
    };
  }, [fragrance, prefs, collection, wishlist, price, size]);

  return (
    <div className="space-y-6">
      <header>
        <p className="label">Purchase advisor</p>
        <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
          Purchase check
        </h1>
        <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
          Enter the price you were quoted. Scentory compares it with your profile, collection and
          wishlist.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section className="panel h-fit p-5">
          <p className="label mb-3">The offer</p>
          <FragrancePicker
            id="purchase-fragrance"
            value={id}
            onChange={(value) => setId(value || null)}
            label="Fragrance"
          />

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label className="label mb-2 block" htmlFor="purchase-price">
                Price ({prefs.currency})
              </label>
              <input
                id="purchase-price"
                className="input num"
                inputMode="decimal"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="e.g. 480"
              />
            </div>
            <div>
              <label className="label mb-2 block" htmlFor="purchase-size">
                Size (ml)
              </label>
              <input
                id="purchase-size"
                className="input num"
                inputMode="numeric"
                value={size}
                onChange={(event) => setSize(event.target.value)}
                placeholder="100"
              />
            </div>
          </div>

          {fragrance ? (
            <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-[11.5px] leading-relaxed text-ink-soft">
              Catalogue: <span className="text-ink">{priceView(fragrance).label}</span>
              {priceView(fragrance).estimated ? ". A guide only, not a quote." : "."}
            </p>
          ) : null}

          <div className="mt-3">
            <label className="label mb-2 block" htmlFor="purchase-retailer">
              Retailer
            </label>
            <input
              id="purchase-retailer"
              className="input"
              value={retailer}
              onChange={(event) => setRetailer(event.target.value)}
              placeholder="Where the price came from"
            />
          </div>

          <div className="mt-3">
            <label className="label mb-2 block" htmlFor="purchase-context">
              Context
            </label>
            <textarea
              id="purchase-context"
              className="textarea min-h-[76px]"
              value={context}
              onChange={(event) => setContext(event.target.value)}
              placeholder="Blind buy? Replacement? Gift?"
            />
          </div>

          <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-ink-soft">
            Prices are entered by you. Scentory holds no retailer feed and will not invent a
            market price or a discount.
          </p>
        </section>

        <div className="space-y-4">
          {!fragrance ? (
            <EmptyState
              icon={Scale}
              title="Choose a fragrance to check"
              body="The advisor compares it with what you own, your saved taste and your wishlist. Without a catalogue record there is nothing to ground the answer in."
            />
          ) : (
            <>
              <section className="panel overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5">
                  <div className="min-w-0">
                    <p className="label">{fragrance.brand}</p>
                    <h2 className="text-[20px] font-semibold leading-snug tracking-[-0.02em]">
                      {fragrance.name}
                    </h2>
                    <p className="mt-1 text-[12px] text-ink-soft">
                      {fragrance.concentration} · {fragrance.family} ·{" "}
                      {releaseYear(fragrance.year)}
                    </p>
                    <AccordRibbon accords={fragrance.accords} count={4} className="mt-3 max-w-[260px]" />
                  </div>
                  {analysis ? (
                    <div className="text-right">
                      <p className="label">Result</p>
                      <p className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.02em] text-accent">
                        {analysis.verdict}
                      </p>
                      <p className="num mt-1 text-[11px] text-ink-soft">
                        profile fit {analysis.profileScore}%
                      </p>
                    </div>
                  ) : null}
                </div>

                {analysis ? (
                  <div className="grid gap-0 sm:grid-cols-2">
                    <div className="p-5">
                      <p className="label mb-2 flex items-center gap-1.5 text-[var(--positive)]">
                        <Check size={12} strokeWidth={2} /> In its favour
                      </p>
                      {analysis.advantages.length === 0 ? (
                        <p className="text-[12.5px] text-ink-soft">
                          Nothing in the data argues for it.
                        </p>
                      ) : (
                        <ul className="space-y-2 text-[12.5px] leading-relaxed">
                          {analysis.advantages.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="border-t border-line p-5 sm:border-l sm:border-t-0">
                      <p className="label mb-2 flex items-center gap-1.5 text-[var(--negative)]">
                        <X size={12} strokeWidth={2} /> Against
                      </p>
                      {analysis.drawbacks.length === 0 ? (
                                                  <p className="text-[12.5px] text-ink-soft">
                          No structural drawback found in the catalogue record.
                        </p>
                      ) : (
                        <ul className="space-y-2 text-[12.5px] leading-relaxed text-ink-soft">
                          {analysis.drawbacks.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ) : null}

                <div className="border-t border-line bg-surface-2/40 px-5 py-3">
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-ink-soft">
                    <span className="num">
                      Price per ml:{" "}
                      {analysis?.perMl !== null && analysis?.perMl !== undefined
                        ? `${money(analysis.perMl, prefs.currency)}/ml`
                        : "add price and size"}
                    </span>
                    {analysis?.gap ? <span>Open category: {analysis.gap.label}</span> : null}
                    {analysis?.wish ? (
                      <span>
                        Wishlist target:{" "}
                        {analysis.wish.targetPrice
                          ? money(analysis.wish.targetPrice, analysis.wish.currency)
                          : "not set"}
                      </span>
                    ) : null}
                    {retailer ? <span>Quoted by {retailer}</span> : null}
                  </div>
                </div>
              </section>

              <section className="panel p-5">
                <p className="label">What this means</p>
                <p className="mt-2 max-w-[70ch] text-[13px] leading-relaxed text-ink-soft">
                  A comparison against catalogue accords and your own records. It is not a
                  measurement, a valuation, or advice on what you can afford. Buy, wait and skip
                  are directions of thought, not instructions.
                </p>
                {context ? (
                  <p className="mt-2 max-w-[70ch] text-[12.5px] leading-relaxed">
                    <span className="label mr-2">Your context</span>
                    {context}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Link href={`/fragrance/${fragrance.id}`} className="btn btn-outline btn-sm">
                    Open the record
                    <ArrowUpRight size={12} strokeWidth={1.8} />
                  </Link>
                  <Link href="/wishlist" className="btn btn-ghost btn-sm">
                    Review wishlist
                  </Link>
                  <Link
                    href={`/layering?a=${fragrance.id}`}
                    className="btn btn-ghost btn-sm"
                  >
                    Layer it instead
                  </Link>
                </div>
              </section>

              {analysis?.similarOwned && analysis.similarOwned.length > 0 ? (
                <section className="rounded-2xl border border-line bg-surface-2/40 p-5">
                  <p className="label flex items-center gap-1.5">
                    <AlertCircle size={12} strokeWidth={1.8} /> Closest bottles you own
                  </p>
                  <ul className="mt-2 space-y-2">
                    {analysis.similarOwned.map((row) => (
                      <li
                        key={row.record.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
                      >
                        <Link href={`/fragrance/${row.fragrance.id}`} className="link">
                          {row.fragrance.name}
                        </Link>
                        <span className="num text-ink-soft">
                          {row.overlap}% overlap · {row.record.bottleSize ?? "?"} ml ·{" "}
                          {row.record.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

