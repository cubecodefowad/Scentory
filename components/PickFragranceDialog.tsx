"use client";

import { useState } from "react";
import { Dialog } from "./Dialog";
import { FragrancePicker } from "./FragrancePicker";
import { getFragrance } from "@/lib/catalogue";
import type { Fragrance } from "@/lib/types";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  actionLabel?: string;
  excludeIds?: string[];
  onPick: (fragrance: Fragrance) => void;
};

export function PickFragranceDialog({
  open,
  onClose,
  title,
  eyebrow,
  actionLabel = "Add",
  excludeIds,
  onPick,
}: Props) {
  const [value, setValue] = useState<string | null>(null);
  const selected = value ? getFragrance(value) : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      eyebrow={eyebrow}
      width="md"
    >
      <div className="space-y-4">
        <FragrancePicker
          id="pick-fragrance"
          value={value}
          onChange={(id) => setValue(id || null)}
          excludeIds={excludeIds}
          label="Catalogue"
          placeholder="Search the catalogue by name, house or note"
        />
        <p className="text-[11.5px] leading-relaxed text-ink-soft">
          Scentory can only work with records that exist in the connected catalogue. Nothing is
          invented to fill a gap.
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!selected}
            onClick={() => {
              if (selected) {
                onPick(selected);
                setValue(null);
                onClose();
              }
            }}
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
