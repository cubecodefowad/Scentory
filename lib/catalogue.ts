import data from "@/data/catalogue.json";
import type { Fragrance } from "./types";

type CatalogueFile = {
  meta: { name: string; sourceVersion: string; note: string };
  fragrances: Fragrance[];
};

const catalogue = data as CatalogueFile;

export const CATALOGUE = catalogue.fragrances;
export const CATALOGUE_META = catalogue.meta;

const byId = new Map(CATALOGUE.map((f) => [f.id, f]));

export function getFragrance(id: string): Fragrance | undefined {
  return byId.get(id);
}

export const FAMILIES = Array.from(new Set(CATALOGUE.map((f) => f.family))).sort();
export const BRANDS = Array.from(new Set(CATALOGUE.map((f) => f.brand))).sort();
export const CONCENTRATIONS = Array.from(
  new Set(CATALOGUE.map((f) => f.concentration)),
).sort();
export const GENDERS = Array.from(new Set(CATALOGUE.map((f) => f.gender))).sort();

export const ALL_NOTES = Array.from(
  new Set(
    CATALOGUE.flatMap((f) => [...f.notes.top, ...f.notes.heart, ...f.notes.base]),
  ),
).sort();

export const ALL_ACCORDS = Array.from(
  new Set(CATALOGUE.flatMap((f) => f.accords.map((a) => a.name))),
).sort();

export const ALL_PERFUMERS = Array.from(
  new Set(CATALOGUE.map((f) => f.perfumer).filter(Boolean) as string[]),
).sort();

export function notesOf(fragrance: Fragrance): string[] {
  return [...fragrance.notes.top, ...fragrance.notes.heart, ...fragrance.notes.base];
}

export function searchCatalogue(query: string): Fragrance[] {
  const term = query.trim().toLowerCase();
  if (!term) return CATALOGUE;
  return CATALOGUE.filter((fragrance) => {
    const haystack = [
      fragrance.name,
      fragrance.brand,
      fragrance.family,
      fragrance.concentration,
      fragrance.perfumer ?? "",
      ...notesOf(fragrance),
      ...fragrance.accords.map((a) => a.name),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(term);
  });
}
