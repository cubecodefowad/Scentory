"use client";

import { useState } from "react";
import { Dialog } from "./Dialog";
import { useScentory } from "@/lib/store";
import type { Fragrance, Ownership } from "@/lib/types";

type Props = {
  fragrance: Fragrance | null;
  open: boolean;
  onClose: () => void;
  existing?: Ownership | null;
};

const STATUSES: Ownership["status"][] = ["In rotation", "Finished", "Sold", "Gifted"];

export function AddOwnershipDialog({ fragrance, open, onClose, existing }: Props) {
  const { addOwnership, updateOwnership, prefs, removeOwnership } = useScentory();
  const [size, setSize] = useState(existing?.bottleSize?.toString() ?? "100");
  const [quantity, setQuantity] = useState(existing?.quantity?.toString() ?? "1");
  const [price, setPrice] = useState(existing?.price?.toString() ?? "");
  const [retailer, setRetailer] = useState(existing?.retailer ?? "");
  const [batch, setBatch] = useState(existing?.batchCode ?? "");
  const [date, setDate] = useState(existing?.purchaseDate ?? "");
  const [status, setStatus] = useState<Ownership["status"]>(existing?.status ?? "In rotation");
  const [rating, setRating] = useState(existing?.rating?.toString() ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [shelf, setShelf] = useState(existing?.shelf ?? "");
  const [error, setError] = useState("");

  if (!fragrance) return null;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!fragrance) return;
    const sizeValue = size.trim() ? Number(size) : null;
    const quantityValue = quantity.trim() ? Number(quantity) : 1;
    if (sizeValue !== null && (Number.isNaN(sizeValue) || sizeValue <= 0)) {
      setError("Bottle size must be a number above zero.");
      return;
    }
    if (Number.isNaN(quantityValue) || quantityValue < 1) {
      setError("Quantity must be at least 1.");
      return;
    }
    const payload = {
      fragranceId: fragrance.id,
      bottleSize: sizeValue,
      quantity: quantityValue,
      remaining: existing?.remaining ?? null,
      purchaseDate: date || null,
      price: price.trim() ? Number(price) : null,
      currency: prefs.currency,
      retailer: retailer.trim(),
      batchCode: batch.trim(),
      status,
      rating: rating.trim() ? Number(rating) : null,
      notes: notes.trim(),
      shelf: shelf.trim() || null,
    };
    if (existing) updateOwnership(existing.id, payload);
    else addOwnership(payload);
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={existing ? "Edit bottle" : `Add ${fragrance.name}`}
      eyebrow={`${fragrance.brand} · ${fragrance.concentration}`}
      width="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label mb-2 block" htmlFor="size">
              Bottle size (ml)
            </label>
            <input
              id="size"
              className="input num"
              inputMode="numeric"
              value={size}
              onChange={(event) => setSize(event.target.value)}
              placeholder="100"
            />
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="quantity">
              Quantity
            </label>
            <input
              id="quantity"
              className="input num"
              inputMode="numeric"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="price">
              Price paid ({prefs.currency})
            </label>
            <input
              id="price"
              className="input num"
              inputMode="decimal"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label mb-2 block" htmlFor="retailer">
              Retailer
            </label>
            <input
              id="retailer"
              className="input"
              value={retailer}
              onChange={(event) => setRetailer(event.target.value)}
              placeholder="Where you bought it"
            />
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="date">
              Purchase date
            </label>
            <input
              id="date"
              type="date"
              className="input"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="batch">
              Batch code
            </label>
            <input
              id="batch"
              className="input"
              value={batch}
              onChange={(event) => setBatch(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="shelf">
              Shelf
            </label>
            <input
              id="shelf"
              className="input"
              value={shelf}
              onChange={(event) => setShelf(event.target.value)}
              placeholder="e.g. Winter tray"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label mb-2 block" htmlFor="status">
              Status
            </label>
            <select
              id="status"
              className="select"
              value={status}
              onChange={(event) => setStatus(event.target.value as Ownership["status"])}
            >
              {STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="rating">
              Your rating (1–5)
            </label>
            <input
              id="rating"
              className="input num"
              inputMode="numeric"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div>
          <label className="label mb-2 block" htmlFor="own-notes">
            Personal notes
          </label>
          <textarea
            id="own-notes"
            className="textarea min-h-[84px]"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="How you wear it, what it reminds you of"
          />
        </div>

        {error ? <p className="text-[12.5px] text-[var(--negative)]">{error}</p> : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {existing ? (
            <button
              type="button"
              className="btn btn-ghost text-[var(--negative)]"
              onClick={() => {
                removeOwnership(existing.id);
                onClose();
              }}
            >
              Remove bottle
            </button>
          ) : (
            <span className="text-[11.5px] text-ink-soft">
              Stored on this device. Prices are your own input, never scraped.
            </span>
          )}
          <div className="ml-auto flex gap-2">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {existing ? "Save changes" : "Add to collection"}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
