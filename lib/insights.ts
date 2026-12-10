import { CATALOGUE, getFragrance, notesOf } from "./catalogue";
import { ATTRIBUTE_GROUPS, groupStrength, occasionFit, seasonFit, similarity } from "./engine";
import type { JournalEntry, Ownership, Preferences } from "./types";

export type Bucket = {
  key: string;
  label: string;
  description: string;
};

const BUCKETS: Bucket[] = [
  {
    key: "fresh",
    label: "Fresh everyday",
    description: "Citrus, green or aquatic scents that work without planning.",
  },
  {
    key: "office",
    label: "Office-safe",
    description: "Quiet, clean profiles for close rooms and long days.",
  },
  {
    key: "evening",
    label: "Warm evening",
    description: "Amber, smoke and leather for after dark.",
  },
  {
    key: "summer",
    label: "Hot weather",
    description: "Light structures that hold up in heat and humidity.",
  },
  {
    key: "winter",
    label: "Cold weather",
    description: "Dense, warm profiles built for low temperatures.",
  },
  {
    key: "floral",
    label: "Florals",
    description: "Rose, jasmine, iris and other floral centres.",
  },
  {
    key: "woody",
    label: "Woods",
    description: "Sandalwood, cedar, vetiver and patchouli.",
  },
  {
    key: "smoky",
    label: "Smoke and incense",
    description: "Tobacco, frankincense, birch and leather.",
  },
];

export function bucketMatch(fragranceId: string, bucket: string): boolean {
  const fragrance = getFragrance(fragranceId);
  if (!fragrance) return false;
  const fresh = groupStrength(fragrance, ["Fresh", "Citrus", "Aquatic", "Green", "Aromatic"]);
  switch (bucket) {
    case "fresh":
      return fresh > 0.42;
    case "office":
      return (occasionFit(fragrance).find((o) => o.occasion === "office")?.fit ?? 0) > 0.6;
    case "evening":
      return (occasionFit(fragrance).find((o) => o.occasion === "evening")?.fit ?? 0) > 0.55;
    case "summer":
      return (seasonFit(fragrance).find((s) => s.season === "summer")?.fit ?? 0) > 0.55;
    case "winter":
      return (seasonFit(fragrance).find((s) => s.season === "winter")?.fit ?? 0) > 0.55;
    case "floral":
      return groupStrength(fragrance, ATTRIBUTE_GROUPS.floral) > 0.5;
    case "woody":
      return groupStrength(fragrance, ["Woody", "Sandalwood", "Patchouli"]) > 0.55;
    case "smoky":
      return groupStrength(fragrance, ATTRIBUTE_GROUPS.smoky) > 0.4;
    default:
      return false;
  }
}

export function analyseCollection(collection: Ownership[]) {
  const active = collection.filter((item) => item.status === "In rotation");
  const ids = Array.from(new Set(active.map((item) => item.fragranceId)));
  const coverage = BUCKETS.map((bucket) => ({
    ...bucket,
    count: ids.filter((id) => bucketMatch(id, bucket.key)).length,
    fragranceIds: ids.filter((id) => bucketMatch(id, bucket.key)),
  }));

  const strengths = coverage.filter((bucket) => bucket.count >= 2);
  const gaps = coverage.filter((bucket) => bucket.count === 0);

  const pairs: { a: string; b: string; score: number }[] = [];
  for (let i = 0; i < ids.length; i += 1) {
    for (let j = i + 1; j < ids.length; j += 1) {
      const a = getFragrance(ids[i]);
      const b = getFragrance(ids[j]);
      if (!a || !b) continue;
      const score = similarity(a, b);
      if (score >= 0.86) pairs.push({ a: a.id, b: b.id, score: Math.round(score * 100) });
    }
  }

  const suggestions = gaps.flatMap((gap) => {
    const candidates = CATALOGUE.filter((fragrance) => bucketMatch(fragrance.id, gap.key))
      .filter((fragrance) => !ids.includes(fragrance.id))
      .slice(0, 2);
    return candidates.map((fragrance) => ({ bucket: gap.label, fragranceId: fragrance.id }));
  });

  return { coverage, strengths, gaps, pairs, suggestions, activeIds: ids };
}

export function spendingSummary(collection: Ownership[]) {
  const totals = new Map<string, number>();
  let spendWithPrice = 0;
  for (const item of collection) {
    if (item.price === null) continue;
    spendWithPrice += 1;
    totals.set(item.currency, (totals.get(item.currency) ?? 0) + item.price);
  }
  const byBrand = new Map<string, number>();
  for (const item of collection) {
    if (item.price === null) continue;
    const fragrance = getFragrance(item.fragranceId);
    if (!fragrance) continue;
    byBrand.set(fragrance.brand, (byBrand.get(fragrance.brand) ?? 0) + item.price);
  }
  return {
    totals: [...totals.entries()].map(([currency, total]) => ({ currency, total })),
    priced: spendWithPrice,
    unpriced: collection.length - spendWithPrice,
    byBrand: [...byBrand.entries()]
      .map(([brand, total]) => ({ brand, total }))
      .sort((a, b) => b.total - a.total),
  };
}

export function usageInsights(journal: JournalEntry[], collection: Ownership[]) {
  const counts = new Map<string, number>();
  const occasions = new Map<string, number>();
  for (const entry of journal) {
    for (const item of entry.items) {
      counts.set(item.fragranceId, (counts.get(item.fragranceId) ?? 0) + 1);
    }
    if (entry.occasion) {
      occasions.set(entry.occasion, (occasions.get(entry.occasion) ?? 0) + 1);
    }
  }
  const ownedIds = new Set(collection.map((item) => item.fragranceId));
  const mostWorn = [...counts.entries()]
    .map(([fragranceId, count]) => ({ fragranceId, count }))
    .sort((a, b) => b.count - a.count);
  const neverWorn = [...ownedIds].filter((id) => !counts.has(id));
  const recentlyWorn = new Set(
    journal
      .filter((entry) => {
        const diff = Date.now() - new Date(entry.date).getTime();
        return diff < 1000 * 60 * 60 * 24 * 30;
      })
      .flatMap((entry) => entry.items.map((item) => item.fragranceId)),
  );
  const notRecentlyWorn = [...ownedIds].filter((id) => !recentlyWorn.has(id));

  return {
    mostWorn,
    neverWorn,
    notRecentlyWorn,
    occasions: [...occasions.entries()]
      .map(([occasion, count]) => ({ occasion, count }))
      .sort((a, b) => b.count - a.count),
    totalEntries: journal.length,
    totalWears: journal.reduce((sum, entry) => sum + entry.items.length, 0),
  };
}

export function profileMatches(fragranceId: string, prefs: Preferences): string[] {
  const fragrance = getFragrance(fragranceId);
  if (!fragrance) return [];
  const reasons: string[] = [];
  if (prefs.families.includes(fragrance.family)) reasons.push(`${fragrance.family} family`);
  const notes = notesOf(fragrance);
  const noteHits = prefs.notes.filter((note) => notes.includes(note));
  if (noteHits.length) reasons.push(...noteHits.map((note) => `${note} note`));
  const accordHits = prefs.accords.filter((accord) =>
    fragrance.accords.some((entry) => entry.name === accord),
  );
  if (accordHits.length) reasons.push(...accordHits.map((accord) => `${accord} accord`));
  return reasons;
}
