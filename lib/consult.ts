import { CATALOGUE, notesOf } from "./catalogue";
import {
  ATTRIBUTE_GROUPS,
  explain,
  groupStrength,
  parseRequirements,
  recommend,
  scoreFragrance,
} from "./engine";
import { clarifyChips, composeIntro, followUpChips } from "./narration";
import { priceView } from "./pricing";
import type { Fragrance, Preferences, Recommendation, Requirements } from "./types";

/** One turn of the conversation, as sent by the browser. */
export type ConsultTurn = { role: "user" | "assistant"; content: string };

/** The strict shape Gemini must return from the classification step. */
export type Classification = {
  notes: string[];
  excludeNotes: string[];
  accords: string[];
  excludeAccords: string[];
  families: string[];
  seasons: string[];
  occasions: string[];
  gender: string | null;
  concentration: string | null;
  maxBudgetSar: number | null;
  region: string | null;
  brands: string[];
  wishes: string;
  needsFollowUp: boolean;
  followUpQuestion: string | null;
  avoidSweet: boolean;
};

export type ConsultPick = { id: string; reason: string; drawback: string };

export type ConsultAnswer = {
  mode: "gemini" | "local";
  intro: string;
  cards: Recommendation[];
  followUp: string | null;
  chips: string[];
  needsClarification?: boolean;
};

const SEASONS = ["winter", "spring", "summer", "autumn"];
const OCCASIONS = ["office", "evening", "date", "daily", "formal", "summer", "gym"];

export function emptyClassification(): Classification {
  return {
    notes: [],
    excludeNotes: [],
    accords: [],
    excludeAccords: [],
    families: [],
    seasons: [],
    occasions: [],
    gender: null,
    concentration: null,
    maxBudgetSar: null,
    region: null,
    brands: [],
    wishes: "",
    needsFollowUp: false,
    followUpQuestion: null,
    avoidSweet: false,
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function strings(value: unknown, limit = 12): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .map((entry) => text(entry))
        .filter(Boolean)
        .slice(0, limit),
    ),
  );
}

function titleCase(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function normalGender(value: unknown): string | null {
  const raw = text(value).toLowerCase();
  if (!raw) return null;
  if (raw.startsWith("men") || raw === "male") return "Men";
  if (raw.startsWith("women") || raw === "female") return "Women";
  if (raw.includes("unisex")) return "Unisex";
  return null;
}

function normalConcentration(value: unknown): string | null {
  const raw = text(value).toLowerCase();
  if (!raw) return null;
  if (raw.includes("extrait")) return "Extrait de Parfum";
  if (raw.includes("toilette") || raw === "edt") return "Eau de Toilette";
  if (raw.includes("cologne") || raw === "edc") return "Eau de Cologne";
  if (raw === "parfum") return "Parfum";
  if (raw.includes("parfum") || raw === "edp") return "Eau de Parfum";
  return null;
}

export function normaliseClassification(raw: unknown): Classification {
  const value = (raw ?? {}) as Record<string, unknown>;
  const followUp = text(value.followUpQuestion);
  const budget = Number(value.maxBudgetSar);
  return {
    notes: strings(value.notes),
    excludeNotes: strings(value.excludeNotes),
    accords: strings(value.accords),
    excludeAccords: strings(value.excludeAccords),
    families: strings(value.families),
    seasons: strings(value.seasons)
      .map((season) => season.toLowerCase())
      .filter((season) => SEASONS.includes(season)),
    occasions: strings(value.occasions)
      .map((occasion) => occasion.toLowerCase())
      .filter((occasion) => OCCASIONS.includes(occasion)),
    gender: normalGender(value.gender),
    concentration: normalConcentration(value.concentration),
    maxBudgetSar: Number.isFinite(budget) && budget > 0 ? budget : null,
    region: text(value.region) || null,
    brands: strings(value.brands),
    wishes: text(value.wishes),
    needsFollowUp: value.needsFollowUp === true,
    followUpQuestion: followUp || null,
    avoidSweet: value.avoidSweet === true,
  };
}

export function isMiddleEast(region: string | null): boolean {
  return /\b(arab|arabian|gulf|khaleeji|khaleej|middle[ -]eastern)\b/i.test(region ?? "");
}

/** Turn the classification into the shape the local scorer understands. */
export function requirementsFrom(
  classification: Classification,
  raw: string,
): Requirements {
  const base = parseRequirements(raw);
  return {
    ...base,
    raw,
    notes: Array.from(new Set([...classification.notes, ...base.notes])).slice(0, 12),
    accords: Array.from(
      new Set([...classification.accords.map(titleCase), ...base.accords]),
    ),
    families: Array.from(new Set([...classification.families, ...base.families])),
    brands: Array.from(new Set([...classification.brands, ...base.brands])),
    excludeNotes: classification.excludeNotes,
    excludeAccords: classification.excludeAccords.map(titleCase),
    excludeFamilies: [],
    excludeBrands: [],
    seasons: classification.seasons,
    occasions: classification.occasions,
    gender: classification.gender,
    concentration: classification.concentration,
    houseTypes: isMiddleEast(classification.region) ? ["middle-eastern"] : [],
    budget: classification.maxBudgetSar,
    currency: classification.maxBudgetSar ? "SAR" : null,
    avoidSweet: classification.avoidSweet,
  };
}

export type ShortlistItem = { fragrance: Fragrance; score: number };

/**
 * Hard exclusions run before Gemini sees anything. Gemini ranks what is left;
 * it never gets a chance to override a constraint the user set.
 */
export function buildShortlist(
  classification: Classification,
  requirements: Requirements,
  prefs: Preferences | null,
  ownedIds: string[],
  limit = 40,
): ShortlistItem[] {
  const excludedNotes = classification.excludeNotes.map((note) => note.toLowerCase());
  const excludedAccords = new Set(
    classification.excludeAccords.flatMap((accord) => {
      const group = ATTRIBUTE_GROUPS[accord.toLowerCase()];
      return group ?? [titleCase(accord)];
    }),
  );
  const owned = new Set(ownedIds);
  const disliked = new Set(prefs?.dislikedIds ?? []);
  const dislikedAccords = new Set(prefs?.dislikedAccords ?? []);
  const dislikedNotes = (prefs?.dislikedNotes ?? []).map((note) => note.toLowerCase());
  const brands = classification.brands.map((brand) => brand.toLowerCase());

  return CATALOGUE.filter((fragrance) => {
    if (owned.has(fragrance.id) || disliked.has(fragrance.id)) return false;
    if (brands.length > 0 && !brands.includes(fragrance.brand.toLowerCase())) {
      return false;
    }
    if (
      requirements.houseTypes.length > 0 &&
      !requirements.houseTypes.includes((fragrance.houseType ?? "").toLowerCase())
    ) {
      return false;
    }
    if (classification.seasons.length > 0) {
      const tags = (fragrance.seasons ?? []).map((season) => season.toLowerCase());
      if (!classification.seasons.some((season) => tags.includes(season))) return false;
    }
    if (
      classification.gender &&
      classification.gender !== "Unisex" &&
      fragrance.gender !== classification.gender &&
      fragrance.gender !== "Unisex"
    ) {
      return false;
    }
    if (
      classification.concentration &&
      !fragrance.concentration.toLowerCase().includes(classification.concentration.toLowerCase())
    ) {
      return false;
    }
    if (classification.maxBudgetSar) {
      const price = priceView(fragrance);
      const low = price.priceSar ?? price.minSar ?? 0;
      if (low > classification.maxBudgetSar) return false;
    }
    if (
      (classification.avoidSweet || requirements.avoidSweet) &&
      groupStrength(fragrance, ATTRIBUTE_GROUPS.sweet) > 0.5
    ) {
      return false;
    }
    const fragranceNotes = notesOf(fragrance).map((note) => note.toLowerCase());
    if (
      fragranceNotes.some((entry) =>
        excludedNotes.some((note) => entry.includes(note)),
      )
    ) {
      return false;
    }
    if (
      fragranceNotes.some((entry) =>
        dislikedNotes.some((note) => entry.includes(note)),
      )
    ) {
      return false;
    }
    if (fragrance.accords.some((accord) => excludedAccords.has(accord.name))) return false;
    if (fragrance.accords.some((accord) => dislikedAccords.has(accord.name))) return false;
    return true;
  })
    .map((fragrance) => ({
      fragrance,
      score: scoreFragrance(fragrance, requirements, prefs).score,
    }))
    .sort(
      (a, b) => b.score - a.score || a.fragrance.name.localeCompare(b.fragrance.name),
    )
    .slice(0, limit);
}

/** The compact candidate list Gemini may choose from. */
export function shortlistPayload(shortlist: ShortlistItem[]) {
  return shortlist.map(({ fragrance }) => ({
    id: fragrance.id,
    name: fragrance.name,
    house: fragrance.brand,
    family: fragrance.family,
    concentration: fragrance.concentration,
    seasons: fragrance.seasons ?? [],
    occasions: fragrance.occasions ?? [],
    accords: fragrance.accords.map((accord) => accord.name),
    notes: notesOf(fragrance).slice(0, 8),
  }));
}

function cleanSentence(value: unknown, max = 240): string {
  return text(value).replace(/\s+/g, " ").slice(0, max);
}

/** Keep only picks whose id is in the shortlist and that have both sentences. */
export function cardsFromPicks(
  picks: ConsultPick[],
  shortlist: ShortlistItem[],
  requirements: Requirements,
  prefs: Preferences | null,
): Recommendation[] {
  const byId = new Map(shortlist.map((item) => [item.fragrance.id, item]));
  const cards: Recommendation[] = [];
  for (const pick of picks) {
    const item = byId.get(text(pick.id));
    if (!item) continue;
    if (cards.some((card) => card.fragranceId === item.fragrance.id)) continue;
    const reason = cleanSentence(pick.reason);
    const drawback = cleanSentence(pick.drawback);
    if (!reason || !drawback) continue;
    cards.push({
      fragranceId: item.fragrance.id,
      score: scoreFragrance(item.fragrance, requirements, prefs).score,
      matched: [],
      reasons: [reason],
      drawbacks: [drawback],
    });
    if (cards.length >= 5) break;
  }
  return cards;
}

/** Last few user turns plus the new message, for the local parser's memory. */
export function conversationText(message: string, history: ConsultTurn[]): string {
  const earlier = history
    .filter((turn) => turn.role === "user")
    .map((turn) => turn.content)
    .slice(-2);
  return [...earlier, message].join(". ");
}

/** The no-key path: the same deterministic engine the app already used. */
export function localAnswer(
  message: string,
  history: ConsultTurn[],
  prefs: Preferences | null,
  ownedIds: string[],
): ConsultAnswer {
  const parsed = parseRequirements(conversationText(message, history));
  const result = recommend(parsed, {
    prefs,
    personalisation: prefs?.personalisation ?? false,
    ownedIds,
    limit: 4,
  });
  const cards: Recommendation[] = result.items.map((item) => {
    const { reasons, drawbacks } = explain(item, parsed);
    return {
      fragranceId: item.fragrance.id,
      score: item.score,
      matched: item.matched,
      reasons,
      drawbacks,
    };
  });
  const needsClarification = result.needsClarification === true;
  return {
    mode: "local",
    intro: needsClarification
      ? (result.followUp as string)
      : composeIntro(parsed, cards, result.notices),
    cards: needsClarification ? [] : cards,
    followUp: needsClarification ? result.followUp : null,
    chips: needsClarification ? clarifyChips() : followUpChips(parsed),
    needsClarification,
  };
}
