"use client";

import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FragranceCard } from "@/components/FragranceCard";
import { EmptyState } from "@/components/EmptyState";
import { ScrollRail } from "@/components/ScrollRail";
import {
  ALL_ACCORDS,
  ALL_PERFUMERS,
  BRANDS,
  CATALOGUE_META,
  CONCENTRATIONS,
  FAMILIES,
  GENDERS,
} from "@/lib/catalogue";
import { searchCatalogue } from "@/lib/catalogue";
import { cn } from "@/lib/ui";

const SORTS = [
  { value: "editorial", label: "Catalogue order" },
  { value: "newest", label: "Newest release" },
  { value: "oldest", label: "Oldest release" },
  { value: "name", label: "Name A–Z" },
  { value: "house", label: "House A–Z" },
];

export default function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("All");
  const [brand, setBrand] = useState("All");
  const [gender, setGender] = useState("All");
  const [concentration, setConcentration] = useState("All");
  const [perfumer, setPerfumer] = useState("All");
  const [accords, setAccords] = useState<string[]>([]);
  const [sort, setSort] = useState("editorial");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("q");
    if (fromUrl) setQuery(fromUrl);
  }, []);

  const results = useMemo(() => {
    let list = searchCatalogue(query);
    if (family !== "All") list = list.filter((f) => f.family === family);
    if (brand !== "All") list = list.filter((f) => f.brand === brand);
    if (gender !== "All") list = list.filter((f) => f.gender === gender);
    if (concentration !== "All") list = list.filter((f) => f.concentration === concentration);
    if (perfumer !== "All") list = list.filter((f) => f.perfumer === perfumer);
    if (accords.length > 0) {
      list = list.filter((f) => accords.every((name) => f.accords.some((a) => a.name === name)));
    }
    const sorted = [...list];
    switch (sort) {
      case "newest":
        sorted.sort((a, b) => b.year - a.year);
        break;
      case "oldest":
        sorted.sort((a, b) => a.year - b.year);
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "house":
        sorted.sort((a, b) => a.brand.localeCompare(b.brand));
        break;
      default:
        break;
    }
    return sorted;
  }, [query, family, brand, gender, concentration, perfumer, accords, sort]);

  const activeCount =
    (family !== "All" ? 1 : 0) +
    (brand !== "All" ? 1 : 0) +
    (gender !== "All" ? 1 : 0) +
    (concentration !== "All" ? 1 : 0) +
    (perfumer !== "All" ? 1 : 0) +
    accords.length +
    (query.trim() ? 1 : 0);

  function reset() {
    setQuery("");
    setFamily("All");
    setBrand("All");
    setGender("All");
    setConcentration("All");
    setPerfumer("All");
    setAccords([]);
    setSort("editorial");
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Discover</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Browse the catalogue
          </h1>
          <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
            Filter by house, family, note or perfumer.
          </p>
        </div>
        <p className="num text-[12px] text-ink-soft">
          {results.length} of {searchCatalogue("").length} · {CATALOGUE_META.sourceVersion}
        </p>
      </header>

      <section className="panel p-4" aria-label="Catalogue filters">
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.6}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft"
          />
          <label htmlFor="catalogue-search" className="sr-only">
            Search the catalogue
          </label>
          <input
            id="catalogue-search"
            className="input h-11 pl-10 text-[15px]"
            placeholder="Search name, house, note or perfumer…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <ScrollRail className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {["All", ...FAMILIES].map((option) => (
            <button
              key={option}
              type="button"
              className="chip shrink-0"
              data-active={family === option}
              onClick={() => setFamily(option)}
            >
              {option}
            </button>
          ))}
        </ScrollRail>

        <div className="mt-4 flex items-center justify-between gap-2 sm:hidden">
          <button
            type="button"
            className="chip h-9"
            data-active={showFilters}
            onClick={() => setShowFilters((open) => !open)}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal size={12} strokeWidth={1.8} />
            Filters
            {activeCount > 0 ? <span className="num">{activeCount}</span> : null}
          </button>
        </div>

        <div
          className={`mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 ${showFilters ? "" : "hidden sm:grid"}`}
        >
          <div>
            <label className="label mb-1.5 block" htmlFor="filter-brand">
              House
            </label>
            <select
              id="filter-brand"
              className="select"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
            >
              <option value="All">All houses</option>
              {BRANDS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label mb-1.5 block" htmlFor="filter-gender">
              Cut
            </label>
            <select
              id="filter-gender"
              className="select"
              value={gender}
              onChange={(event) => setGender(event.target.value)}
            >
              <option value="All">All</option>
              {GENDERS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label mb-1.5 block" htmlFor="filter-concentration">
              Concentration
            </label>
            <select
              id="filter-concentration"
              className="select"
              value={concentration}
              onChange={(event) => setConcentration(event.target.value)}
            >
              <option value="All">All</option>
              {CONCENTRATIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label mb-1.5 block" htmlFor="filter-perfumer">
              Perfumer
            </label>
            <select
              id="filter-perfumer"
              className="select"
              value={perfumer}
              onChange={(event) => setPerfumer(event.target.value)}
            >
              <option value="All">All</option>
              {ALL_PERFUMERS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label mb-1.5 block" htmlFor="filter-sort">
              Sort
            </label>
            <select
              id="filter-sort"
              className="select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className={`mt-4 border-t border-line pt-3.5 ${showFilters ? "" : "hidden sm:block"}`}
        >
          <p className="label mb-2">Accords</p>
          <ScrollRail className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {ALL_ACCORDS.map((option) => (
              <button
                key={option}
                type="button"
                className="chip h-[26px] shrink-0 text-[11.5px]"
                data-active={accords.includes(option)}
                onClick={() =>
                  setAccords((current) =>
                    current.includes(option)
                      ? current.filter((item) => item !== option)
                      : [...current, option],
                  )
                }
              >
                {option}
              </button>
            ))}
          </ScrollRail>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
          <p className="text-[11.5px] text-ink-soft">
            {activeCount > 0
              ? `${activeCount} filter${activeCount === 1 ? "" : "s"} active`
              : "No filters active"}
          </p>
          <button
            type="button"
            className={cn("btn btn-ghost btn-sm", activeCount === 0 && "opacity-40")}
            onClick={reset}
            disabled={activeCount === 0}
          >
            <RotateCcw size={12} strokeWidth={1.7} />
            Reset
          </button>
        </div>
      </section>

      {results.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nothing matches that combination"
          body={`The catalogue holds ${CATALOGUE_META.count ?? searchCatalogue("").length} fragrances. Try fewer accords, or ask the consultant to look for the closest available profile.`}
          action={
            <button type="button" className="btn btn-outline btn-sm" onClick={reset}>
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((fragrance) => (
            <FragranceCard key={fragrance.id} fragrance={fragrance} />
          ))}
        </div>
      )}

      <p className="border-t border-line pt-4 text-[12px] leading-relaxed text-ink-soft">
        Source: {CATALOGUE_META.name}. {CATALOGUE_META.note}{" "}
        <a
          href="https://10ml.com/perfume-api"
          target="_blank"
          rel="noreferrer"
          className="link"
        >
          Data: 10ML Fragrance Index
        </a>
        .
      </p>
    </div>
  );
}
