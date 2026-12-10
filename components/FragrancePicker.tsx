"use client";

import { Check, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { CATALOGUE, getFragrance, searchCatalogue } from "@/lib/catalogue";
import { cn } from "@/lib/ui";

type Props = {
  value: string | null;
  onChange: (id: string) => void;
  excludeIds?: string[];
  placeholder?: string;
  label?: string;
  id?: string;
};

export function FragrancePicker({
  value,
  onChange,
  excludeIds = [],
  placeholder = "Search by name, brand or note",
  label,
  id,
}: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = value ? getFragrance(value) : null;

  const options = useMemo(() => {
    const base = query.trim() ? searchCatalogue(query) : CATALOGUE;
    return base.filter((fragrance) => !excludeIds.includes(fragrance.id)).slice(0, 7);
  }, [query, excludeIds]);

  if (selected) {
    return (
      <div>
        {label ? <p className="label mb-2">{label}</p> : null}
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-surface px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-medium">{selected.name}</p>
            <p className="truncate text-[11.5px] text-ink-soft">
              {selected.brand} · {selected.concentration}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost h-7 w-7 shrink-0 px-0"
            onClick={() => onChange("")}
            aria-label={`Clear ${selected.name}`}
          >
            <X size={14} strokeWidth={1.7} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {label ? (
        <label className="label mb-2 block" htmlFor={id}>
          {label}
        </label>
      ) : null}
      <div className="relative">
        <Search
          size={15}
          strokeWidth={1.6}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft"
        />
        <input
          id={id}
          className="input pl-9"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id ?? "picker"}-list`}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 140)}
        />
      </div>
      {open ? (
        <ul
          id={`${id ?? "picker"}-list`}
          role="listbox"
          className="scroll-thin absolute z-20 mt-1.5 max-h-[280px] w-full overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow)]"
        >
          {options.length === 0 ? (
            <li className="px-3 py-3 text-[13px] text-ink-soft">
              No catalogue entry matches “{query}”.
            </li>
          ) : (
            options.map((fragrance) => (
              <li key={fragrance.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-surface-2",
                  )}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onChange(fragrance.id);
                    setQuery("");
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px]">{fragrance.name}</span>
                    <span className="block truncate text-[11.5px] text-ink-soft">
                      {fragrance.brand}
                    </span>
                  </span>
                  <Check size={13} className="shrink-0 text-ink-soft" strokeWidth={1.8} />
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
