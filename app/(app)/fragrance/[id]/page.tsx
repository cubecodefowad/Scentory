"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  GitCompare,
  Heart,
  MessageSquareText,
  Plus,
  Scale,
  Sparkles,
  ThumbsDown,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AccordRibbon } from "@/components/AccordRibbon";
import { AddOwnershipDialog } from "@/components/AddOwnershipDialog";
import { Bottle } from "@/components/Bottle";
import { EmptyState } from "@/components/EmptyState";
import { FragranceCard } from "@/components/FragranceCard";
import { SectionHeader } from "@/components/SectionHeader";
import { wellStyle } from "@/lib/accords";
import { CATALOGUE_META, getFragrance } from "@/lib/catalogue";
import { similarFragrances } from "@/lib/engine";
import { profileMatches } from "@/lib/insights";
import { priceView } from "@/lib/pricing";
import { useScentory } from "@/lib/store";
import type { Fragrance } from "@/lib/types";
import { cn, releaseYear } from "@/lib/ui";

export default function FragrancePage() {
  const params = useParams<{ id: string }>();
  const fragrance = getFragrance(params.id);
  const store = useScentory();
  const { prefs, wishlist, ownedIds, viewFragrance } = store;
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (fragrance) viewFragrance(fragrance.id);
  }, [fragrance, viewFragrance]);

  const similar = useMemo(
    () => (fragrance ? similarFragrances(fragrance, 3) : []),
    [fragrance],
  );

  if (!fragrance) {
    return (
      <EmptyState
        icon={Sparkles}
        title="This fragrance is not in the catalogue"
        body="The record may have been withdrawn, or the link is wrong. Scentory never shows a page it cannot ground in catalogue data."
        action={
          <Link href="/discover" className="btn btn-outline btn-sm">
            Browse the catalogue
          </Link>
        }
      />
    );
  }

  const saved = wishlist.find((item) => item.fragranceId === fragrance.id);
  const owned = ownedIds.includes(fragrance.id);
  const liked = prefs.likedIds.includes(fragrance.id);
  const disliked = prefs.dislikedIds.includes(fragrance.id);
  const matches = profileMatches(fragrance.id, prefs);
  const topAccords = [...fragrance.accords].sort((a, b) => b.weight - a.weight);
  const price = priceView(fragrance);
  const houseType = fragrance.houseType
    ? fragrance.houseType.replace(/-/g, " ").replace(/^./, (letter) => letter.toUpperCase())
    : "Not listed";

  const why = `The opening is ${fragrance.notes.top
    .slice(0, 2)
    .join(" and ")
    .toLowerCase()}. The heart adds ${fragrance.notes.heart
    .slice(0, 3)
    .join(", ")
    .toLowerCase()}, and the base rests on ${fragrance.notes.base
    .slice(0, 3)
    .join(", ")
    .toLowerCase()}. Its accords read as ${topAccords
    .slice(0, 3)
    .map((a) => a.name.toLowerCase())
    .join(", ")}.`;

  return (
    <div className="space-y-9">
      <Link
        href="/discover"
        className="link inline-flex items-center gap-1.5 text-[12.5px]"
      >
        <ArrowLeft size={13} strokeWidth={1.7} />
        Catalogue
      </Link>

      <section className="grid gap-0 overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-[380px_minmax(0,1fr)]">
        <div
          className="well relative flex min-h-[300px] items-center justify-center border-b border-line p-8 lg:border-b-0 lg:border-r"
          style={wellStyle(fragrance.accords)}
        >
          <Bottle
            accords={fragrance.accords}
            variant={fragrance.concentration === "Eau de Cologne" ? "dropper" : "flacon"}
            className="h-[230px]"
          />
          <span className="absolute left-5 top-5 text-[12px] text-ink-soft">
            {fragrance.family}
          </span>
        </div>

        <div className="flex flex-col p-6 sm:p-8">
          <p className="label">{fragrance.brand}</p>
          <h1 className="mt-2 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[36px]">
            {fragrance.name}
          </h1>
          <p className="mt-3 max-w-[52ch] text-[14px] leading-relaxed text-ink-soft">
            {fragrance.description}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line py-4 text-[12.5px] sm:grid-cols-4">
            {[
              ["Concentration", fragrance.concentration],
              ["Released", releaseYear(fragrance.year)],
              ["Perfumer", fragrance.perfumer ?? "Not listed"],
              ["Cut", fragrance.gender],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="label">{label}</dt>
                <dd className="mt-1 leading-snug">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5">
            <AccordRibbon accords={fragrance.accords} height="md" labels />
          </div>

          <p className="mt-3 text-[12px] leading-relaxed text-ink-soft">
            <span className="text-ink">{price.label}</span>
            {price.estimated ? ` — ${price.basis}` : ""}
          </p>

          {matches.length > 0 ? (
            <p className="mt-4 text-[12px] text-ink-soft">
              <span className="text-accent">Matches your profile:</span> {matches.join(" · ")}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAddOpen(true)}
            >
              {owned ? <Plus size={14} strokeWidth={1.8} /> : <Plus size={14} strokeWidth={1.8} />}
              {owned ? "Add another bottle" : "Add to collection"}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                if (saved) store.removeWishlist(saved.id);
                else
                  store.addWishlist({
                    fragranceId: fragrance.id,
                    priority: "Medium",
                    targetPrice: null,
                    currency: prefs.currency,
                    notes: "",
                  });
              }}
            >
              <Bookmark
                size={14}
                strokeWidth={1.8}
                className={saved ? "fill-accent text-accent" : ""}
              />
              {saved ? "Saved" : "Save"}
            </button>
            <Link href={`/compare?a=${fragrance.id}`} className="btn btn-outline">
              <GitCompare size={14} strokeWidth={1.8} />
              Compare
            </Link>
            <Link
              href={`/purchase?fragrance=${fragrance.id}`}
              className="btn btn-ghost"
            >
              <Scale size={14} strokeWidth={1.8} />
              Purchase check
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="label mr-1">Your taste</span>
            <button
              type="button"
              className="chip"
              data-active={liked}
              onClick={() => store.togglePref("likedIds", fragrance.id)}
              aria-pressed={liked}
            >
              <Heart size={12} strokeWidth={1.8} />
              I like this
            </button>
            <button
              type="button"
              className="chip"
              data-active={disliked}
              onClick={() => store.togglePref("dislikedIds", fragrance.id)}
              aria-pressed={disliked}
            >
              <ThumbsDown size={12} strokeWidth={1.8} />
              Not for me
            </button>
            <span className="text-[11px] text-ink-soft">Feeds future rankings.</span>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          <section className="panel p-6">
            <SectionHeader eyebrow="Scent structure" title="How it is built">
              Catalogue note pyramid, in the order the listed notes appear.
            </SectionHeader>
            <div className="grid gap-6 sm:grid-cols-3">
              {(
                [
                  ["Top", fragrance.notes.top],
                  ["Heart", fragrance.notes.heart],
                  ["Base", fragrance.notes.base],
                ] as const
              ).map(([layer, notes], index) => (
                <div key={layer} className="border-t border-line pt-3">
                  <p className="label flex items-center justify-between">
                    {layer}
                    <span className="num text-ink-soft/60">0{index + 1}</span>
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {notes.map((note) => (
                      <li key={note} className="text-[13px]">
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section>
            <SectionHeader title="Why it smells this way" />
            <div className="panel p-6">
              <p className="max-w-[68ch] text-[14px] leading-relaxed">{why}</p>
              <p className="mt-3 max-w-[68ch] text-[12px] leading-relaxed text-ink-soft">
                This reading uses only the listed notes and accords. Scentory does not add
                performance claims — no longevity, projection or sillage numbers exist in the
                connected catalogue.
              </p>
            </div>
          </section>

          <section>
            <SectionHeader
              eyebrow="Community"
              title="Review intelligence"
              action={{ label: "What is needed", href: "/profile#data" }}
            >
              Licensed review data is required before any sentiment appears.
            </SectionHeader>
            <div className="rounded-2xl border border-line bg-surface-2/40 p-6">
              <div className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-soft">
                  <MessageSquareText size={17} strokeWidth={1.7} />
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-[-0.02em]">No review data</h3>
                  <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-ink-soft">
                    Scentory has no licensed review data, so it does not show sentiment. When
                    that data is connected, this panel will show the number of reviews, the
                    language, and the recurring themes, attributed to reviewers.
                  </p>
                  <p className="mt-3 text-[11.5px] text-ink-soft">
                    Catalogue rating: not provided · Personal rating:{" "}
                    {owned ? "add one on your bottle record" : "not owned"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <SectionHeader
              eyebrow="Closest records"
              title="Similar in the catalogue"
              action={{ label: "All fragrances", href: "/discover" }}
            >
              Ranked by accord cosine similarity and shared notes. A derived relationship, not a
              catalogue claim.
            </SectionHeader>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {similar.map((item) => (
                <FragranceCard
                  key={item.fragrance.id}
                  fragrance={item.fragrance}
                  note={`${item.score}% overlap`}
                />
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="panel p-5">
            <p className="label">More</p>
            <div className="mt-3 space-y-2">
              <Link
                href={`/consultant?q=${encodeURIComponent(
                  `Something in the ${fragrance.family} family, different from ${fragrance.name}.`,
                )}`}
                className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5 text-[13px] transition-colors hover:bg-line"
              >
                Find a neighbouring scent
                <ArrowRight size={14} strokeWidth={1.7} className="text-ink-soft" />
              </Link>
              <Link
                href={`/layering?a=${fragrance.id}`}
                className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5 text-[13px] transition-colors hover:bg-line"
              >
                Layer it with something
                <ArrowRight size={14} strokeWidth={1.7} className="text-ink-soft" />
              </Link>
              <Link
                href={`/journal?fragrance=${fragrance.id}`}
                className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5 text-[13px] transition-colors hover:bg-line"
              >
                Log it in the journal
                <ArrowRight size={14} strokeWidth={1.7} className="text-ink-soft" />
              </Link>
            </div>
          </section>

          <section className="panel-quiet p-5">
            <p className="label">Catalogue record</p>
            <dl className="mt-3 space-y-2 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Internal ID</dt>
                <dd className="truncate">{fragrance.id}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">Source</dt>
                <dd>{CATALOGUE_META.sourceVersion}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">House country</dt>
                <dd>{fragrance.houseCountry ?? "Not listed"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">House type</dt>
                <dd>{houseType}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-soft">FragDB ID</dt>
                <dd className="text-ink-soft">Not connected</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
              FragDB identifiers and versioning are preserved when the licensed dataset replaces
              this file.
            </p>
          </section>

          <section className="rounded-2xl border border-line bg-surface-2/50 p-5">
            <p className="label">Limits</p>
            <ul className="mt-2.5 space-y-2 text-[12px] leading-relaxed text-ink-soft">
              <li>No shop price or stock is stored. Any price shown is marked est. price.</li>
              <li>No longevity, projection or sillage numbers.</li>
              <li>
                Seasons and occasions are catalogue tags where the source gives them,
                otherwise derived from accords.
              </li>
            </ul>
            <Link href="/profile#method" className="link mt-3 inline-block text-[12px]">
              How Scentory works
            </Link>
          </section>

          {saved ? (
            <section className="rounded-2xl border border-line p-5">
              <p className="label">On your wishlist</p>
              <p className="mt-2 text-[12.5px] text-ink-soft">
                Priority {saved.priority.toLowerCase()}
                {saved.targetPrice ? ` · target ${saved.targetPrice}` : " · no target price"}
              </p>
              <Link href="/wishlist" className="link mt-2 inline-block text-[12px]">
                Open wishlist
                <ArrowUpRight size={12} className="ml-1 inline" />
              </Link>
            </section>
          ) : null}
        </aside>
      </div>

      <p className="border-t border-line pt-4 text-[11px] leading-relaxed text-ink-soft">
        <Link
          href="https://10ml.com/perfume-api"
          target="_blank"
          rel="noreferrer"
          className="link"
        >
          Data: 10ML Fragrance Index
        </Link>
        . Notes, accords, seasons and house details come from that source. Scentory adds no
        ratings, reviews or shop prices.
      </p>

      <AddOwnershipDialog
        key={`${fragrance.id}-${addOpen}`}
        fragrance={fragrance as Fragrance}
        open={addOpen}
        onClose={() => setAddOpen(false)}
      />
    </div>
  );
}
