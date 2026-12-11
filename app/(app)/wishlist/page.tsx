"use client";

import Link from "next/link";
import { Bookmark, Plus, Scale, Trash2 } from "lucide-react";
import { useState } from "react";
import { AddOwnershipDialog } from "@/components/AddOwnershipDialog";
import { AccordRibbon } from "@/components/AccordRibbon";
import { Bottle } from "@/components/Bottle";
import { EmptyState } from "@/components/EmptyState";
import { PickFragranceDialog } from "@/components/PickFragranceDialog";
import { wellStyle } from "@/lib/accords";
import { getFragrance } from "@/lib/catalogue";
import { useScentory } from "@/lib/store";
import type { Fragrance, WishlistItem } from "@/lib/types";
import { money } from "@/lib/ui";

export default function WishlistPage() {
  const store = useScentory();
  const { wishlist, prefs } = store;
  const [pickOpen, setPickOpen] = useState(false);
  const [addFragrance, setAddFragrance] = useState<Fragrance | null>(null);

  const totalTarget = wishlist.reduce((sum, item) => sum + (item.targetPrice ?? 0), 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Wishlist</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Your wishlist
          </h1>
          <p className="mt-2 max-w-[56ch] text-[14px] leading-relaxed text-ink-soft">
            Saved fragrances and your own target prices. Scentory does not show a price it cannot
            verify.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setPickOpen(true)}>
          <Plus size={15} strokeWidth={1.8} />
          Save a fragrance
        </button>
      </header>

      {wishlist.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          body="Save a fragrance from the catalogue or a consultant answer. The purchase check uses this list."
          action={
            <Link href="/discover" className="btn btn-primary btn-sm">
              Browse the catalogue
            </Link>
          }
        />
      ) : (
        <>
          <p className="num text-[12px] text-ink-soft">
            {wishlist.length} saved
            {totalTarget > 0 ? ` · targets total ${money(totalTarget, prefs.currency)}` : ""}
          </p>
          <div className="grid gap-3 lg:grid-cols-2">
            {wishlist.map((item: WishlistItem) => {
              const fragrance = getFragrance(item.fragranceId);
              if (!fragrance) return null;
              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-line bg-surface"
                >
                  <div className="flex gap-4 p-4">
                    <Link
                      href={`/fragrance/${fragrance.id}`}
                      className="well flex h-[112px] w-[86px] shrink-0 items-center justify-center rounded-lg border border-line"
                      style={wellStyle(fragrance.accords)}
                    >
                      <Bottle
                        accords={fragrance.accords}
                        className="h-[92px]"
                        label={`${fragrance.name} bottle illustration`}
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="label truncate">{fragrance.brand}</p>
                      <Link href={`/fragrance/${fragrance.id}`}>
                        <h2 className="text-[17px] font-semibold leading-snug tracking-[-0.02em] hover:text-accent">
                          {fragrance.name}
                        </h2>
                      </Link>
                      <p className="mt-0.5 text-[11.5px] text-ink-soft">
                        {fragrance.concentration} · {fragrance.family}
                      </p>
                      <AccordRibbon accords={fragrance.accords} count={4} className="mt-2.5" />

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div>
                          <label className="label mb-1 block" htmlFor={`priority-${item.id}`}>
                            Priority
                          </label>
                          <select
                            id={`priority-${item.id}`}
                            className="select h-8 py-0 text-[12px]"
                            value={item.priority}
                            onChange={(event) =>
                              store.updateWishlist(item.id, {
                                priority: event.target.value as WishlistItem["priority"],
                              })
                            }
                          >
                            <option>High</option>
                            <option>Medium</option>
                            <option>Low</option>
                          </select>
                        </div>
                        <div>
                          <label className="label mb-1 block" htmlFor={`target-${item.id}`}>
                            Target ({item.currency})
                          </label>
                          <input
                            id={`target-${item.id}`}
                            className="input h-8 py-0 text-[12px] num"
                            inputMode="decimal"
                            value={item.targetPrice ?? ""}
                            placeholder="Optional"
                            onChange={(event) =>
                              store.updateWishlist(item.id, {
                                targetPrice: event.target.value ? Number(event.target.value) : null,
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-line px-4 py-2">
                    <label className="sr-only" htmlFor={`notes-${item.id}`}>
                      Note about {fragrance.name}
                    </label>
                    <input
                      id={`notes-${item.id}`}
                      className="w-full border-0 bg-transparent py-1 text-[12px] text-ink placeholder:text-ink-soft/70 focus:shadow-none"
                      placeholder="Why you want it, where you would wear it…"
                      value={item.notes}
                      onChange={(event) =>
                        store.updateWishlist(item.id, { notes: event.target.value })
                      }
                    />
                  </div>

                  <div className="flex items-center gap-1 border-t border-line px-3 py-2">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setAddFragrance(fragrance)}
                    >
                      <Plus size={12} strokeWidth={1.8} /> Add to collection
                    </button>
                    <Link
                      href={`/purchase?fragrance=${fragrance.id}${
                        item.targetPrice ? `&price=${item.targetPrice}` : ""
                      }`}
                      className="btn btn-ghost btn-sm"
                    >
                      <Scale size={12} strokeWidth={1.8} /> Purchase check
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm ml-auto text-[var(--negative)]"
                      onClick={() => store.removeWishlist(item.id)}
                      aria-label={`Remove ${fragrance.name} from wishlist`}
                    >
                      <Trash2 size={12} strokeWidth={1.7} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <PickFragranceDialog
        open={pickOpen}
        onClose={() => setPickOpen(false)}
        title="Save a fragrance"
        eyebrow="From the connected catalogue"
        actionLabel="Save to wishlist"
        onPick={(fragrance) => {
          store.addWishlist({
            fragranceId: fragrance.id,
            priority: "Medium",
            targetPrice: null,
            currency: prefs.currency,
            notes: "",
          });
        }}
      />

      <AddOwnershipDialog
        key={`wish-${addFragrance?.id ?? "none"}`}
        fragrance={addFragrance}
        open={addFragrance !== null}
        onClose={() => setAddFragrance(null)}
      />
    </div>
  );
}
