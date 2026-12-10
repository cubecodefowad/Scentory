"use client";

import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  NotebookPen,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { FragrancePicker } from "@/components/FragrancePicker";
import { getFragrance } from "@/lib/catalogue";
import { usageInsights } from "@/lib/insights";
import { useScentory } from "@/lib/store";
import type { JournalFragrance } from "@/lib/types";
import { cn, dateLabel, todayISO, uid } from "@/lib/ui";

const OCCASIONS = ["Daily", "Office", "Evening", "Date", "Weekend", "Special occasion"];

function monthGrid(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<number | null> = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function JournalPage() {
  const store = useScentory();
  const { journal, collection } = store;
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [occasion, setOccasion] = useState("Daily");
  const [weather, setWeather] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<JournalFragrance[]>([]);
  const [month, setMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    const fragrance = new URLSearchParams(window.location.search).get("fragrance");
    if (fragrance && getFragrance(fragrance)) {
      setItems([{ fragranceId: fragrance, sprays: null, performance: "" }]);
      setOpen(true);
    }
  }, []);

  const editingKey = date;
  const dayEntries = useMemo(
    () => journal.filter((entry) => entry.date === date),
    [journal, date],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of journal) map.set(entry.date, (map.get(entry.date) ?? 0) + 1);
    return map;
  }, [journal]);

  const usage = useMemo(() => usageInsights(journal, collection), [journal, collection]);
  const cells = monthGrid(month);
  const monthLabel = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const selectedEntries = selectedDate
    ? journal.filter((entry) => entry.date === selectedDate)
    : [];

  function resetForm() {
    setDate(todayISO());
    setOccasion("Daily");
    setWeather("");
    setNotes("");
    setItems([]);
  }

  function save() {
    if (items.length === 0) return;
    store.addJournal({ date, occasion, weather: weather.trim(), notes: notes.trim(), items });
    resetForm();
    setOpen(false);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Journal</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Fragrance journal
          </h1>
          <p className="mt-2 max-w-[56ch] text-[14px] leading-relaxed text-ink-soft">
            One entry can hold several fragrances. Add sprays or notes if you want them.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <Plus size={15} strokeWidth={1.8} />
          Log a wear
        </button>
      </header>

      {journal.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="No entries yet"
          body="Log what you wore today. Two taps is enough."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
              Log your first wear
            </button>
          }
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <section className="panel p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{monthLabel}</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="btn btn-ghost h-8 w-8 px-0"
                  onClick={() =>
                    setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
                  }
                  aria-label="Previous month"
                >
                  <ChevronLeft size={15} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setMonth(new Date());
                    setSelectedDate(null);
                  }}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="btn btn-ghost h-8 w-8 px-0"
                  onClick={() =>
                    setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
                  }
                  aria-label="Next month"
                >
                  <ChevronRight size={15} strokeWidth={1.7} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
                <div key={day} className="label pb-1 text-center">
                  {day}
                </div>
              ))}
              {cells.map((day, index) => {
                if (day === null) return <div key={`empty-${index}`} />;
                const iso = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const has = byDate.has(iso);
                const isToday = iso === todayISO();
                const isSelected = iso === selectedDate;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(isSelected ? null : iso)}
                    className={cn(
                      "relative flex h-11 flex-col items-center justify-center rounded-lg border text-[12.5px] transition-colors sm:h-12",
                      isSelected
                        ? "border-accent bg-accent-wash text-accent"
                        : has
                          ? "border-line bg-surface-2/70 text-ink"
                          : "border-transparent text-ink-soft hover:bg-surface-2/60",
                      isToday && !isSelected ? "border-line-strong" : "",
                    )}
                    aria-label={`${dateLabel(iso)}${has ? ", has entries" : ""}`}
                    aria-pressed={isSelected}
                  >
                    <span className="num">{day}</span>
                    {has ? (
                      <span
                        className="absolute bottom-1.5 h-[3px] w-[3px] rounded-full bg-accent"
                        aria-hidden
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {selectedDate ? (
              <div className="mt-4 border-t border-line pt-4">
                <p className="label mb-2">{dateLabel(selectedDate)}</p>
                {selectedEntries.length === 0 ? (
                  <p className="text-[12.5px] text-ink-soft">
                    No entry on this day.{" "}
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setDate(selectedDate);
                        setOpen(true);
                      }}
                    >
                      Log one
                    </button>
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {selectedEntries.map((entry) => (
                      <li key={entry.id} className="text-[13px]">
                        {entry.items
                          .map((item) => getFragrance(item.fragranceId)?.name)
                          .filter(Boolean)
                          .join(", ")}{" "}
                        <span className="text-ink-soft">· {entry.occasion}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </section>

          {journal.length > 0 ? (
            <section>
              <h2 className="mb-3 text-[18px] font-semibold tracking-[-0.02em]">Timeline</h2>
              <ul className="space-y-2.5">
                {journal.slice(0, 14).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-4"
                  >
                    <div className="min-w-0">
                      <p className="label">{dateLabel(entry.date)}</p>
                      <p className="mt-1 text-[13.5px]">
                        {entry.items
                          .map((item) => {
                            const fragrance = getFragrance(item.fragranceId);
                            if (!fragrance) return null;
                            return (
                              <Link
                                key={item.fragranceId}
                                href={`/fragrance/${fragrance.id}`}
                                className="link mr-2"
                              >
                                {fragrance.name}
                                {item.sprays ? (
                                  <span className="text-ink-soft"> ×{item.sprays}</span>
                                ) : null}
                              </Link>
                            );
                          })
                          .filter(Boolean)}
                      </p>
                      <p className="mt-1 text-[11.5px] text-ink-soft">
                        {entry.occasion}
                        {entry.weather ? ` · ${entry.weather}` : ""}
                      </p>
                      {entry.notes ? (
                        <p className="mt-1.5 max-w-[62ch] text-[12px] leading-relaxed text-ink-soft">
                          {entry.notes}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost h-7 w-7 px-0 text-ink-soft"
                      onClick={() => store.removeJournal(entry.id)}
                      aria-label={`Delete entry from ${dateLabel(entry.date)}`}
                    >
                      <Trash2 size={13} strokeWidth={1.7} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="panel p-5">
            <p className="label">Wear count</p>
            <dl className="mt-2.5 space-y-1.5 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Entries</dt>
                <dd className="num">{usage.totalEntries}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Fragrances worn</dt>
                <dd className="num">{usage.totalWears}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Owned, never logged</dt>
                <dd className="num">{usage.neverWorn.length}</dd>
              </div>
            </dl>
          </section>

          {usage.mostWorn.length > 0 ? (
            <section className="panel p-5">
              <p className="label">Most worn</p>
              <ol className="mt-2.5 space-y-2">
                {usage.mostWorn.slice(0, 4).map((row, index) => {
                  const fragrance = getFragrance(row.fragranceId);
                  if (!fragrance) return null;
                  return (
                    <li key={row.fragranceId} className="flex items-baseline gap-2 text-[12.5px]">
                      <span className="num text-[10px] text-ink-soft">0{index + 1}</span>
                      <span className="flex-1 truncate">{fragrance.name}</span>
                      <span className="num text-ink-soft">{row.count}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}

          {usage.occasions.length > 0 ? (
            <section className="panel p-5">
              <p className="label">Occasions</p>
              <ul className="mt-2.5 space-y-1.5">
                {usage.occasions.map((row) => (
                  <li key={row.occasion} className="flex justify-between text-[12.5px]">
                    <span className="text-ink-soft">{row.occasion}</span>
                    <span className="num">{row.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {usage.neverWorn.length > 0 ? (
            <section className="rounded-2xl border border-line bg-surface-2/40 p-5">
              <p className="label">Unworn bottles</p>
              <ul className="mt-2 space-y-1.5 text-[12px] text-ink-soft">
                {usage.neverWorn.slice(0, 5).map((id) => {
                  const fragrance = getFragrance(id);
                  return fragrance ? <li key={id}>{fragrance.name}</li> : null;
                })}
              </ul>
              <p className="mt-2 text-[11px] leading-snug text-ink-soft">
                Not a problem. Some bottles are for two weeks a year.
              </p>
            </section>
          ) : null}
        </aside>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Log a wear"
        eyebrow={dateLabel(date)}
        width="lg"
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label mb-2 block" htmlFor="journal-date">
                Date
              </label>
              <input
                id="journal-date"
                type="date"
                className="input"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <div>
              <label className="label mb-2 block" htmlFor="journal-occasion">
                Occasion
              </label>
              <select
                id="journal-occasion"
                className="select"
                value={occasion}
                onChange={(event) => setOccasion(event.target.value)}
              >
                {OCCASIONS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="label mb-2">Fragrances worn</p>
            {items.length > 0 ? (
              <ul className="mb-2 space-y-2">
                {items.map((item) => {
                  const fragrance = getFragrance(item.fragranceId);
                  if (!fragrance) return null;
                  return (
                    <li
                      key={item.fragranceId}
                      className="rounded-lg border border-line bg-surface-2/40 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13px]">{fragrance.name}</p>
                          <p className="text-[11px] text-ink-soft">{fragrance.brand}</p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost h-7 w-7 px-0"
                          onClick={() =>
                            setItems((current) =>
                              current.filter((row) => row.fragranceId !== item.fragranceId),
                            )
                          }
                          aria-label={`Remove ${fragrance.name}`}
                        >
                          <X size={13} strokeWidth={1.8} />
                        </button>
                      </div>
                      <div className="mt-2 grid grid-cols-[88px_minmax(0,1fr)] gap-2">
                        <input
                          className="input h-8 py-0 text-[12px] num"
                          placeholder="Sprays"
                          inputMode="numeric"
                          value={item.sprays ?? ""}
                          onChange={(event) =>
                            setItems((current) =>
                              current.map((row) =>
                                row.fragranceId === item.fragranceId
                                  ? {
                                      ...row,
                                      sprays: event.target.value
                                        ? Number(event.target.value)
                                        : null,
                                    }
                                  : row,
                              ),
                            )
                          }
                          aria-label={`Sprays of ${fragrance.name}`}
                        />
                        <input
                          className="input h-8 py-0 text-[12px]"
                          placeholder="How it sat on skin"
                          value={item.performance}
                          onChange={(event) =>
                            setItems((current) =>
                              current.map((row) =>
                                row.fragranceId === item.fragranceId
                                  ? { ...row, performance: event.target.value }
                                  : row,
                              ),
                            )
                          }
                          aria-label={`Performance notes for ${fragrance.name}`}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <FragrancePicker
              key={`journal-picker-${items.length}-${editingKey}`}
              id="journal-fragrance"
              value={null}
              excludeIds={items.map((item) => item.fragranceId)}
              onChange={(id) => {
                if (!id) return;
                setItems((current) =>
                  current.some((row) => row.fragranceId === id)
                    ? current
                    : [...current, { fragranceId: id, sprays: null, performance: "" }],
                );
              }}
              placeholder="Add a fragrance you wore"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label mb-2 block" htmlFor="journal-weather">
                Weather (optional)
              </label>
              <input
                id="journal-weather"
                className="input"
                placeholder="e.g. 31°C, dry, evening"
                value={weather}
                onChange={(event) => setWeather(event.target.value)}
              />
            </div>
            <div>
              <label className="label mb-2 block" htmlFor="journal-notes">
                Notes (optional)
              </label>
              <input
                id="journal-notes"
                className="input"
                placeholder="A thought to keep"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </div>

          {dayEntries.length > 0 ? (
            <p className="text-[11.5px] text-ink-soft">
              {dayEntries.length} existing {dayEntries.length === 1 ? "entry" : "entries"} on this
              day. A new entry is added alongside them.
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={save}
              disabled={items.length === 0}
            >
              Save entry
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
