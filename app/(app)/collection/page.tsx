"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  LayoutGrid,
  Library,
  List,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AccordRibbon } from "@/components/AccordRibbon";
import { AddOwnershipDialog } from "@/components/AddOwnershipDialog";
import { Bottle } from "@/components/Bottle";
import { EmptyState } from "@/components/EmptyState";
import { PickFragranceDialog } from "@/components/PickFragranceDialog";
import { ScrollRail } from "@/components/ScrollRail";
import { wellStyle } from "@/lib/accords";
import { getFragrance } from "@/lib/catalogue";
import { useScentory } from "@/lib/store";
import type { Fragrance, Ownership } from "@/lib/types";
import { cn, dateLabel, money, pricePerMl } from "@/lib/ui";

const STATUSES: Array<Ownership["status"] | "All"> = [
  "All",
  "In rotation",
  "Finished",
  "Sold",
  "Gifted",
];

export default function CollectionPage() {
  const { collection, prefs, addOwnership } = useScentory();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("In rotation");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [groupBy, setGroupBy] = useState<"none" | "brand" | "family" | "shelf">("none");
  const [shelf, setShelf] = useState("All");
  const [pickOpen, setPickOpen] = useState(false);
  const [addFragrance, setAddFragrance] = useState<Fragrance | null>(null);
  const [editing, setEditing] = useState<Ownership | null>(null);

  const shelves = useMemo(
    () =>
      Array.from(
        new Set(collection.map((item) => item.shelf).filter(Boolean) as string[]),
      ).sort(),
    [collection],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return collection.filter((item) => {
      if (status !== "All" && item.status !== status) return false;
      if (shelf !== "All" && item.shelf !== shelf) return false;
      const fragrance = getFragrance(item.fragranceId);
      if (!fragrance) return false;
      if (!term) return true;
      return (
        fragrance.name.toLowerCase().includes(term) ||
        fragrance.brand.toLowerCase().includes(term) ||
        item.notes.toLowerCase().includes(term) ||
        (item.retailer ?? "").toLowerCase().includes(term)
      );
    });
  }, [collection, query, status, shelf]);

  const groups = useMemo(() => {
    if (groupBy === "none") return [{ key: "", items: filtered }];
    const map = new Map<string, Ownership[]>();
    for (const item of filtered) {
      const fragrance = getFragrance(item.fragranceId);
      if (!fragrance) continue;
      const key =
        groupBy === "brand"
          ? fragrance.brand
          : groupBy === "family"
            ? fragrance.family
            : item.shelf ?? "No shelf";
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, items]) => ({ key, items }));
  }, [filtered, groupBy]);

  const active = collection.filter((item) => item.status === "In rotation");
  const spend = active.reduce((sum, item) => sum + (item.price ?? 0), 0);
  const priced = active.filter((item) => item.price !== null).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Collection</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Your collection
          </h1>
          <p className="mt-2 max-w-[56ch] text-[14px] leading-relaxed text-ink-soft">
            Bottles, sizes and prices you entered. Stored on this device.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setPickOpen(true)}>
          <Plus size={15} strokeWidth={1.8} />
          Add a bottle
        </button>
      </header>

      {collection.length === 0 ? (
        <EmptyState
          icon={Library}
          title="Your shelf is empty"
          body="Add what you own. Recommendations stop suggesting it, and insights can compare it with the catalogue."
          action={
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setPickOpen(true)}>
                Add your first bottle
              </button>
              <Link href="/discover" className="btn btn-outline btn-sm">
                Browse the catalogue
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "In rotation", value: String(active.length), note: "bottles on the shelf" },
              {
                label: "Distinct scents",
                value: String(new Set(active.map((item) => item.fragranceId)).size),
                note: "fragrances represented",
              },
              {
                label: "Recorded spend",
                value: priced > 0 ? money(spend, prefs.currency) : "—",
                note: `${priced} of ${active.length} have a price you entered`,
              },
              {
                label: "Shelves",
                value: String(shelves.length),
                note: shelves.length ? shelves.slice(0, 2).join(" · ") : "No custom shelves yet",
              },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4">
                <p className="label">{stat.label}</p>
                <p className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em]">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-[11px] leading-snug text-ink-soft">{stat.note}</p>
              </div>
            ))}
          </section>

          <section className="panel p-3.5" aria-label="Collection controls">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search
                  size={14}
                  strokeWidth={1.6}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft"
                />
                <input
                  className="input h-9 pl-8 text-[13px]"
                  placeholder="Search your bottles, retailers or notes"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search collection"
                />
              </div>

              <ScrollRail className="-mx-1 flex w-full gap-1.5 overflow-x-auto px-1 pb-1 sm:w-auto sm:overflow-visible sm:px-0 sm:pb-0">
                {STATUSES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className="chip h-[30px] shrink-0"
                    data-active={status === option}
                    onClick={() => setStatus(option)}
                  >
                    {option}
                  </button>
                ))}
              </ScrollRail>

              <div className="ml-auto flex items-center gap-1.5">
                <select
                  className="select h-9 w-auto text-[12.5px]"
                  value={groupBy}
                  onChange={(event) =>
                    setGroupBy(event.target.value as typeof groupBy)
                  }
                  aria-label="Group collection"
                >
                  <option value="none">Ungrouped</option>
                  <option value="brand">By brand</option>
                  <option value="family">By family</option>
                  <option value="shelf">By shelf</option>
                </select>
                {shelves.length > 0 ? (
                  <select
                    className="select h-9 w-auto text-[12.5px]"
                    value={shelf}
                    onChange={(event) => setShelf(event.target.value)}
                    aria-label="Filter by shelf"
                  >
                    <option value="All">All shelves</option>
                    {shelves.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : null}
                <div className="flex overflow-hidden rounded-lg border border-line">
                  <button
                    type="button"
                    aria-label="Grid view"
                    aria-pressed={view === "grid"}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center",
                      view === "grid" ? "bg-surface-2 text-ink" : "text-ink-soft",
                    )}
                    onClick={() => setView("grid")}
                  >
                    <LayoutGrid size={14} strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    aria-pressed={view === "list"}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center border-l border-line",
                      view === "list" ? "bg-surface-2 text-ink" : "text-ink-soft",
                    )}
                    onClick={() => setView("list")}
                  >
                    <List size={14} strokeWidth={1.6} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No bottles match"
              body="Try a different status, shelf or search term."
              action={
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setQuery("");
                    setStatus("All");
                    setShelf("All");
                  }}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="space-y-8">
              {groups.map((group) => (
                <section key={group.key || "all"}>
                  {group.key ? (
                    <div className="mb-3 flex items-baseline gap-3">
                      <h2 className="display text-[20px]">{group.key}</h2>
                      <span className="num text-[11px] text-ink-soft">{group.items.length}</span>
                      <span className="flex-1 border-t border-line" />
                    </div>
                  ) : null}

                  {view === "grid" ? (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {group.items.map((item) => {
                        const fragrance = getFragrance(item.fragranceId);
                        if (!fragrance) return null;
                        return (
                          <article
                            key={item.id}
                            className="group overflow-hidden rounded-2xl border border-line bg-surface"
                          >
                            <div className="flex gap-3.5 p-3.5">
                              <Link
                                href={`/fragrance/${fragrance.id}`}
                                className="well flex h-[92px] w-[72px] shrink-0 items-center justify-center rounded-lg border border-line"
                                style={wellStyle(fragrance.accords)}
                              >
                                <Bottle
                                  accords={fragrance.accords}
                                  className="h-[76px]"
                                  label={`${fragrance.name} bottle illustration`}
                                />
                              </Link>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="label truncate">{fragrance.brand}</p>
                                    <Link href={`/fragrance/${fragrance.id}`}>
                                      <h3 className="truncate text-[15px] font-semibold leading-snug hover:text-accent">
                                        {fragrance.name}
                                      </h3>
                                    </Link>
                                  </div>
                                  <button
                                    type="button"
                                    className="btn btn-ghost h-7 w-7 shrink-0 px-0"
                                    onClick={() => setEditing(item)}
                                    aria-label={`Edit ${fragrance.name}`}
                                  >
                                    <Pencil size={13} strokeWidth={1.6} />
                                  </button>
                                </div>
                                <p className="mt-1 text-[11.5px] text-ink-soft">
                                  {item.bottleSize ? `${item.bottleSize} ml` : "Size not set"} ·{" "}
                                  {item.quantity} bottle{item.quantity === 1 ? "" : "s"}
                                </p>
                                <AccordRibbon accords={fragrance.accords} count={4} className="mt-2" />
                                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-soft">
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5",
                                      item.status === "In rotation"
                                        ? "bg-accent-wash text-accent"
                                        : "bg-surface-2",
                                    )}
                                  >
                                    {item.status === "In rotation" ? (
                                      <Check size={9} strokeWidth={2.2} />
                                    ) : null}
                                    {item.status}
                                  </span>
                                  {item.rating ? <span>Your rating {item.rating}/5</span> : null}
                                  {item.price !== null ? (
                                    <span className="num">
                                      {money(item.price, item.currency)}
                                      {pricePerMl(item.price, item.bottleSize) !== null
                                        ? ` · ${money(pricePerMl(item.price, item.bottleSize), item.currency)}/ml`
                                        : ""}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                            {item.notes || item.shelf || item.purchaseDate ? (
                              <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-line px-3.5 py-2 text-[11px] text-ink-soft">
                                {item.shelf ? <span>{item.shelf}</span> : null}
                                {item.purchaseDate ? <span>{dateLabel(item.purchaseDate)}</span> : null}
                                {item.notes ? <span className="truncate">{item.notes}</span> : null}
                              </div>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                      {group.items.map((item, index) => {
                        const fragrance = getFragrance(item.fragranceId);
                        if (!fragrance) return null;
                        return (
                          <div
                            key={item.id}
                            className={cn(
                              "flex flex-wrap items-center gap-4 px-4 py-3",
                              index > 0 && "border-t border-line",
                            )}
                          >
                            <span
                              className="well flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line"
                              style={wellStyle(fragrance.accords)}
                            >
                              <Bottle
                                accords={fragrance.accords}
                                className="h-[30px]"
                                label={`${fragrance.name} bottle illustration`}
                              />
                            </span>
                            <div className="min-w-[160px] flex-1">
                              <p className="text-[13px]">{fragrance.name}</p>
                              <p className="text-[11px] text-ink-soft">{fragrance.brand}</p>
                            </div>
                            <span className="w-[110px] text-[12px] text-ink-soft">
                              {item.bottleSize ? `${item.bottleSize} ml` : "—"}
                            </span>
                            <span className="w-[110px] text-[12px] text-ink-soft">{item.status}</span>
                            <span className="w-[90px] text-[12px] text-ink-soft num">
                              {item.rating ? `${item.rating}/5` : "—"}
                            </span>
                            <span className="w-[130px] text-[12px] text-ink-soft num">
                              {item.price !== null ? money(item.price, item.currency) : "—"}
                            </span>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setEditing(item)}
                            >
                              <Pencil size={12} strokeWidth={1.7} /> Edit
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/40 p-4">
        <p className="max-w-[62ch] text-[12px] leading-relaxed text-ink-soft">
          Your records stay separate from catalogue data. Catalogue updates cannot overwrite your
          sizes, prices or notes.
        </p>
        <Link href="/insights" className="link inline-flex items-center gap-1 text-[12px]">
          Collection insights
          <ArrowUpRight size={12} strokeWidth={1.8} />
        </Link>
      </section>

      <PickFragranceDialog
        open={pickOpen}
        onClose={() => setPickOpen(false)}
        title="Add a bottle"
        eyebrow="Choose the catalogue record"
        actionLabel="Continue"
        onPick={(fragrance) => {
          setAddFragrance(fragrance);
        }}
      />

      <AddOwnershipDialog
        key={`add-${addFragrance?.id ?? "none"}`}
        fragrance={addFragrance}
        open={addFragrance !== null}
        onClose={() => setAddFragrance(null)}
      />

      <AddOwnershipDialog
        key={`edit-${editing?.id ?? "none"}`}
        fragrance={editing ? getFragrance(editing.fragranceId) ?? null : null}
        existing={editing}
        open={editing !== null}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
