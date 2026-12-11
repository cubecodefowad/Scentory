import { ALL_ACCORDS, CATALOGUE, FAMILIES, notesOf } from "./catalogue";
import type {
  Fragrance,
  Preferences,
  Requirements,
  ScoredFragrance,
} from "./types";

/** Groups of catalogue accords that users describe with one everyday word. */
export const ATTRIBUTE_GROUPS: Record<string, string[]> = {
  smoky: ["Smoky", "Incense", "Tobacco", "Leather", "Oud", "Resinous"],
  sweet: ["Sweet", "Vanilla", "Gourmand", "Honey", "Boozy", "Cinnamon"],
  fresh: ["Fresh", "Citrus", "Aquatic", "Green", "Aromatic"],
  woody: ["Woody", "Sandalwood", "Patchouli", "Oud", "Mossy"],
  spicy: ["Warm Spicy", "Fresh Spicy", "Spicy", "Cinnamon"],
  floral: ["Floral", "Rose", "Powdery"],
  citrus: ["Citrus", "Fresh"],
  green: ["Green", "Mossy", "Earthy"],
  musky: ["Musky", "Animalic"],
  amber: ["Amber", "Resinous", "Balsamic"],
  powdery: ["Powdery"],
  leather: ["Leather"],
  tobacco: ["Tobacco"],
  vanilla: ["Vanilla", "Sweet"],
  oud: ["Oud", "Woody"],
  incense: ["Incense", "Smoky", "Resinous"],
  honey: ["Honey", "Sweet"],
  rose: ["Rose", "Floral"],
  clean: ["Fresh", "Musky", "Citrus", "Aquatic"],
  dark: ["Smoky", "Leather", "Oud", "Incense", "Patchouli"],
  dry: ["Woody", "Earthy", "Mineral", "Incense", "Tobacco"],
};

const SEASON_WORDS: Record<string, string[]> = {
  winter: ["winter", "cold", "freezing", "chilly", "december", "january"],
  summer: ["summer", "hot", "heat", "humid", "warm weather", "july", "august"],
  spring: ["spring", "mild", "bloom"],
  autumn: ["autumn", "fall", "october", "november"],
};

const OCCASION_WORDS: Record<string, string[]> = {
  office: ["office", "work", "meeting", "professional", "boardroom"],
  evening: ["evening", "night", "dinner", "party", "celebration"],
  date: ["date", "romantic", "intimate"],
  daily: ["everyday", "daily", "signature", "daytime", "casual", "morning"],
  formal: ["formal", "wedding", "black tie", "occasion"],
  summer: ["beach", "vacation", "holiday"],
  gym: ["gym", "sport", "training"],
};

/** Free-text spots the source tags with words, mapped onto our occasion keys. */
const CATALOGUE_OCCASIONS: Record<string, string> = {
  daytime: "daily",
  casual: "daily",
  daily: "daily",
  morning: "daily",
  office: "office",
  work: "office",
  evening: "evening",
  night: "evening",
  "date night": "date",
  date: "date",
  romantic: "date",
  "special occasion": "formal",
  formal: "formal",
  wedding: "formal",
  "black tie": "formal",
  gym: "gym",
  sport: "gym",
  beach: "summer",
  vacation: "summer",
  holiday: "summer",
};

const NEGATION =
  /\b(without|no|not|nothing|avoid|avoiding|excluding|except|hate|hates|dislike|dislikes|don'?t like|do not like|can'?t stand|skip|minus|never)\b/i;

const CONCENTRATION_WORDS = ["eau de parfum", "eau de toilette", "extrait", "cologne", "parfum"];

function normalise(text: string): string {
  return text.toLowerCase().replace(/[’']/g, "'");
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

/** True when the term is close to a negation word, e.g. "not too smoky". */
function isNegated(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 42), index);
  const clauseBreak = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf(","),
    before.lastIndexOf(";"),
    before.lastIndexOf(" but "),
    before.lastIndexOf(" and "),
  );
  const clause = clauseBreak >= 0 ? before.slice(clauseBreak) : before;
  return NEGATION.test(clause);
}

/**
 * The accord a negated word names. "Not a citrus cologne" removes citrus only,
 * not the whole fresh group. A group word with no accord of its own ("clean",
 * "dark", "dry") still removes its group.
 */
function negatedAccords(group: string[], word: string): string[] {
  const exact = group.find((entry) => entry.toLowerCase() === word);
  return exact ? [exact] : group;
}

function matchAccordTerms(text: string) {
  const wanted: string[] = [];
  const excluded: string[] = [];
  const found: string[] = [];

  for (const [key, group] of Object.entries(ATTRIBUTE_GROUPS)) {
    for (const word of [key, ...group.map((g) => g.toLowerCase())]) {
      const index = text.indexOf(word);
      if (index === -1) continue;
      if (isNegated(text, index)) excluded.push(...negatedAccords(group, word));
      else wanted.push(...group);
      found.push(key);
      break;
    }
  }
  return { wanted: unique(wanted), excluded: unique(excluded), found: unique(found) };
}

function matchNotes(text: string) {
  const wanted: string[] = [];
  const excluded: string[] = [];
  const allNotes = unique(CATALOGUE.flatMap(notesOf));
  for (const note of allNotes) {
    // Whole words only: "first" must not match the note "fir".
    const escaped = note.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`\\b${escaped}\\b`, "i").exec(text);
    if (!match) continue;
    if (isNegated(text, match.index)) excluded.push(note);
    else wanted.push(note);
  }
  return { wanted, excluded };
}

function matchFamilies(text: string) {
  const wanted: string[] = [];
  const excluded: string[] = [];
  for (const family of FAMILIES) {
    const index = text.indexOf(family.toLowerCase());
    if (index === -1) continue;
    if (isNegated(text, index)) excluded.push(family);
    else wanted.push(family);
  }
  return { wanted, excluded };
}

function findSimilarFragment(text: string): Fragrance | null {
  const sorted = [...CATALOGUE].sort((a, b) => b.name.length - a.name.length);
  for (const fragrance of sorted) {
    if (text.includes(fragrance.name.toLowerCase())) return fragrance;
    const brandAndName = `${fragrance.brand} ${fragrance.name}`.toLowerCase();
    if (text.includes(brandAndName)) return fragrance;
  }
  for (const fragrance of sorted) {
    const tokens = fragrance.name.toLowerCase().split(/\s+/).filter((t) => t.length > 4);
    if (tokens.some((token) => text.includes(token))) return fragrance;
  }
  return null;
}

export function emptyRequirements(): Requirements {
  return {
    intent: "recommendation",
    raw: "",
    notes: [],
    accords: [],
    families: [],
    brands: [],
    excludeNotes: [],
    excludeAccords: [],
    excludeFamilies: [],
    excludeBrands: [],
    seasons: [],
    occasions: [],
    budget: null,
    currency: null,
    gender: null,
    concentration: null,
    houseTypes: [],
    similarTo: null,
    avoidSweet: false,
    unmatched: [],
  };
}

export function parseRequirements(raw: string): Requirements {
  const text = normalise(raw);
  const accords = matchAccordTerms(text);
  const notes = matchNotes(text);
  const families = matchFamilies(text);

  const seasons = Object.entries(SEASON_WORDS)
    .filter(([, words]) => words.some((word) => text.includes(word)))
    .map(([season]) => season);

  const occasions = Object.entries(OCCASION_WORDS)
    .filter(([, words]) => words.some((word) => text.includes(word)))
    .map(([occasion]) => occasion);

  const budgetMatch =
    text.match(
      /(?:under|below|less than|max(?:imum)?|budget(?: of| is)?|up to|around|within)\s*(sar|aed|usd|eur|\$|€)?\s*(\d{2,5})/i,
    ) ?? text.match(/(\d{2,5})\s*(sar|aed|usd|eur|riyals?|dirhams?|dollars?|\$|€)/i);

  let budget: number | null = null;
  let currency: string | null = null;
  if (budgetMatch) {
    const first = Number(budgetMatch[1]);
    if (!Number.isNaN(first) && first > 20) {
      budget = first;
      currency = null;
    } else {
      budget = Number(budgetMatch[2]);
      currency = budgetMatch[1]?.toUpperCase() ?? null;
    }
  }
  if (/\bsar\b|riyal/i.test(text)) currency = "SAR";
  else if (/\baed\b|dirham/i.test(text)) currency = "AED";
  else if (/\busd\b|\$/i.test(text)) currency = "USD";
  else if (/\beur\b|€/i.test(text)) currency = "EUR";

  let gender: string | null = null;
  if (/\bmen'?s?\b|masculine|\bfor him\b/.test(text)) gender = "Men";
  else if (/\bwomen'?s?\b|feminine|\bfor her\b/.test(text)) gender = "Women";
  else if (/unisex/.test(text)) gender = "Unisex";

  const concentrationWord = CONCENTRATION_WORDS.find((word) => text.includes(word)) ?? null;
  const concentration =
    concentrationWord && !isNegated(text, text.indexOf(concentrationWord))
      ? concentrationWord
      : null;

  const houseTypes = /\b(arab|arabian|gulf|khaleeji|khaleej|middle[ -]eastern)\b/i.test(text)
    ? ["middle-eastern"]
    : [];

  const similarTo = /similar|alternative|closest|instead of|reminds me/.test(text)
    ? findSimilarFragment(text)
    : null;

  const brands = Array.from(
    new Set(
      CATALOGUE.map((f) => f.brand).filter((brand) =>
        text.includes(brand.toLowerCase()),
      ),
    ),
  );

  const intent: Requirements["intent"] = /compare|versus|\bvs\b/.test(text)
    ? "comparison"
    : /layer|layering|combine|mix with/.test(text)
      ? "layering"
      : similarTo
        ? "similar"
        : accords.found.length === 0 &&
            notes.wanted.length === 0 &&
            families.wanted.length === 0 &&
            seasons.length === 0 &&
            occasions.length === 0 &&
            !budget
          ? "question"
          : "recommendation";

  const knownWords = ["perfume", "fragrance", "scent", "smell", "wear"];
  const unmatched = text
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !knownWords.includes(word));

  const excludedNotes = new Set(notes.excluded);
  const excludedAccords = new Set(accords.excluded);

  return {
    intent,
    raw,
    notes: unique(notes.wanted).filter((note) => !excludedNotes.has(note)),
    accords: unique(accords.wanted).filter((accord) => !excludedAccords.has(accord)),
    families: unique(families.wanted),
    brands,
    excludeNotes: notes.excluded,
    excludeAccords: accords.excluded,
    excludeFamilies: families.excluded,
    excludeBrands: [],
    seasons,
    occasions,
    budget,
    currency,
    gender,
    concentration,
    houseTypes,
    similarTo,
    avoidSweet:
      /\b(no|not|nothing|without|avoid|hate|dislike|don'?t like)\b[^.!,;]{0,24}\b(sweet|sweetness|gourmand|sugar)\b/i.test(
        text,
      ),
    unmatched,
  };
}

const WARM_ACCORDS = ["Citrus", "Fresh", "Aquatic", "Green", "Aromatic", "Mineral"];
const COLD_ACCORDS = [
  "Amber",
  "Vanilla",
  "Smoky",
  "Tobacco",
  "Leather",
  "Oud",
  "Resinous",
  "Balsamic",
  "Cinnamon",
  "Honey",
  "Sweet",
  "Boozy",
];

export function groupStrength(fragrance: Fragrance, group: string[]): number {
  const total = fragrance.accords
    .filter((accord) => group.includes(accord.name))
    .reduce((max, accord) => Math.max(max, accord.weight), 0);
  return total / 100;
}

export function seasonFit(fragrance: Fragrance): { season: string; fit: number }[] {
  // A catalogue season tag is evidence; accords are only a reading. Use the
  // tag when the source gives one, and keep the accord reading as fallback.
  const tagged = (fragrance.seasons ?? []).map((season) => season.toLowerCase());
  if (tagged.length > 0) {
    return ["winter", "summer", "spring", "autumn"].map((season) => ({
      season,
      fit: tagged.includes(season) ? 0.9 : 0.1,
    }));
  }

  const warm = fragrance.accords
    .filter((a) => WARM_ACCORDS.includes(a.name))
    .reduce((sum, a) => sum + a.weight, 0);
  const cold = fragrance.accords
    .filter((a) => COLD_ACCORDS.includes(a.name))
    .reduce((sum, a) => sum + a.weight, 0);
  const green = fragrance.accords
    .filter((a) => ["Green", "Floral", "Fresh", "Mossy"].includes(a.name))
    .reduce((sum, a) => sum + a.weight, 0);
  const woody = fragrance.accords
    .filter((a) => ["Woody", "Patchouli", "Warm Spicy", "Earthy", "Powdery"].includes(a.name))
    .reduce((sum, a) => sum + a.weight, 0);
  const scale = Math.max(
    fragrance.accords.reduce((sum, accord) => sum + accord.weight, 0),
    1,
  );
  return [
    { season: "winter", fit: clamp01(cold / scale) },
    { season: "summer", fit: clamp01(warm / scale) },
    { season: "spring", fit: clamp01(green / scale) },
    { season: "autumn", fit: clamp01(woody / scale) },
  ];
}

export function occasionFit(fragrance: Fragrance): { occasion: string; fit: number }[] {
  const keys = ["office", "evening", "date", "daily", "formal", "summer", "gym"];
  const tagged = new Set(
    (fragrance.occasions ?? []).map(
      (occasion) => CATALOGUE_OCCASIONS[occasion.toLowerCase()] ?? occasion.toLowerCase(),
    ),
  );
  if (keys.some((key) => tagged.has(key))) {
    return keys.map((occasion) => ({
      occasion,
      fit: tagged.has(occasion) ? 0.9 : 0.1,
    }));
  }

  const fresh = groupStrength(fragrance, ["Fresh", "Citrus", "Aquatic", "Aromatic", "Green"]);
  const sweet = groupStrength(fragrance, ["Sweet", "Vanilla", "Gourmand", "Honey", "Praline"]);
  const smoke = groupStrength(fragrance, ATTRIBUTE_GROUPS.smoky);
  const floral = groupStrength(fragrance, ATTRIBUTE_GROUPS.floral);
  const amber = groupStrength(fragrance, ["Amber", "Resinous", "Vanilla"]);
  const woody = groupStrength(fragrance, ["Woody", "Patchouli", "Sandalwood"]);
  return [
    { occasion: "office", fit: clamp01(0.45 * fresh + 0.3 * (1 - smoke) + 0.25 * (1 - sweet)) },
    { occasion: "evening", fit: clamp01(0.4 * smoke + 0.35 * amber + 0.25 * sweet) },
    { occasion: "date", fit: clamp01(0.35 * floral + 0.35 * amber + 0.3 * sweet) },
    { occasion: "daily", fit: clamp01(0.5 * fresh + 0.3 * woody + 0.2 * (1 - smoke)) },
    { occasion: "formal", fit: clamp01(0.35 * woody + 0.3 * floral + 0.2 * amber + 0.15 * (1 - sweet)) },
    { occasion: "summer", fit: clamp01(0.7 * fresh + 0.3 * (1 - smoke)) },
    { occasion: "gym", fit: clamp01(0.8 * fresh + 0.2 * (1 - sweet)) },
  ];
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function accordVector(fragrance: Fragrance): Record<string, number> {
  const vector: Record<string, number> = {};
  for (const accord of fragrance.accords) vector[accord.name] = accord.weight;
  return vector;
}

export function similarity(a: Fragrance, b: Fragrance): number {
  const va = accordVector(a);
  const vb = accordVector(b);
  const keys = unique([...Object.keys(va), ...Object.keys(vb)]);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const key of keys) {
    const x = va[key] ?? 0;
    const y = vb[key] ?? 0;
    dot += x * y;
    magA += x * x;
    magB += y * y;
  }
  const cosine = magA && magB ? dot / Math.sqrt(magA * magB) : 0;
  const notesA = new Set(notesOf(a).map((n) => n.toLowerCase()));
  const notesB = new Set(notesOf(b).map((n) => n.toLowerCase()));
  const shared = [...notesA].filter((n) => notesB.has(n)).length;
  const noteScore = shared / Math.max(1, Math.min(notesA.size, notesB.size));
  return clamp01(0.7 * cosine + 0.3 * noteScore);
}

export function similarFragrances(fragrance: Fragrance, limit = 4): ScoredFragrance[] {
  return CATALOGUE.filter((other) => other.id !== fragrance.id)
    .map((other) => scoreSimilar(fragrance, other))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

function scoreSimilar(reference: Fragrance, candidate: Fragrance): ScoredFragrance {
  const sim = similarity(reference, candidate);
  const sharedNotes = notesOf(candidate).filter((note) =>
    notesOf(reference).map((n) => n.toLowerCase()).includes(note.toLowerCase()),
  );
  return {
    fragrance: candidate,
    score: Math.round(sim * 100),
    factors: [{ label: "Profile overlap", value: sim, weight: 1 }],
    matched: sharedNotes.slice(0, 4),
    notesMissed: [],
    seasonFit: seasonFit(candidate),
    occasions: occasionFit(candidate),
  };
}

const ENGINE_WEIGHTS = {
  notes: 0.25,
  accords: 0.2,
  profile: 0.2,
  family: 0.15,
  context: 0.1,
  review: 0.1,
};

export type RecommendOptions = {
  prefs?: Preferences | null;
  personalisation?: boolean;
  ownedIds?: string[];
  limit?: number;
  includeOwned?: boolean;
};

export type RecommendResult = {
  items: ScoredFragrance[];
  notices: string[];
  followUp: string | null;
  /** True when the message named nothing rankable and one question is needed. */
  needsClarification?: boolean;
};

/** Stable hash so equal scores keep a different order for different messages. */
function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const CLARIFY_QUESTION =
  "What should it feel like — dry and smoky, clean and citrusy, or warm and sweet?";

/** True when the message names something the engine can rank against. */
function hasSignal(requirements: Requirements): boolean {
  return (
    requirements.notes.length > 0 ||
    requirements.accords.length > 0 ||
    requirements.families.length > 0 ||
    requirements.brands.length > 0 ||
    requirements.seasons.length > 0 ||
    requirements.occasions.length > 0 ||
    requirements.budget !== null ||
    requirements.gender !== null ||
    requirements.concentration !== null ||
    requirements.houseTypes.length > 0 ||
    requirements.similarTo !== null ||
    requirements.excludeNotes.length > 0 ||
    requirements.excludeAccords.length > 0 ||
    requirements.excludeFamilies.length > 0 ||
    requirements.excludeBrands.length > 0 ||
    requirements.avoidSweet
  );
}

export function recommend(
  requirements: Requirements,
  options: RecommendOptions = {},
): RecommendResult {
  const prefs = options.personalisation === false ? null : options.prefs ?? null;
  const owned = new Set(options.includeOwned ? [] : options.ownedIds ?? []);
  const notices: string[] = [];

  if (!hasSignal(requirements)) {
    return {
      items: [],
      notices: [],
      followUp: CLARIFY_QUESTION,
      needsClarification: true,
    };
  }

  if (requirements.budget !== null) {
    notices.push(
      `Budget noted (${requirements.currency ?? "SAR"} ${requirements.budget.toLocaleString("en-US")}). The connected catalogue has no verified prices, so budget is not used as a filter. Add a price in the purchase advisor instead.`,
    );
  }

  const excludedAccords = new Set([
    ...requirements.excludeAccords,
    ...(prefs?.dislikedAccords ?? []),
  ]);
  const excludedNotes = new Set([
    ...requirements.excludeNotes.map((n) => n.toLowerCase()),
    ...(prefs?.dislikedNotes ?? []).map((n) => n.toLowerCase()),
  ]);
  const excludedFamilies = new Set([
    ...requirements.excludeFamilies,
    ...(prefs?.dislikedFamilies ?? []),
  ]);
  const excludedBrands = new Set([
    ...requirements.excludeBrands,
    ...(prefs?.excludedBrands ?? []),
  ]);

  const hardFiltered = CATALOGUE.filter((fragrance) => {
    if (owned.has(fragrance.id)) return false;
    if (prefs?.dislikedIds.includes(fragrance.id)) return false;
    if (excludedBrands.has(fragrance.brand)) return false;
    if (excludedFamilies.has(fragrance.family)) return false;
    if (fragrance.accords.some((a) => excludedAccords.has(a.name))) return false;
    if (notesOf(fragrance).some((n) => excludedNotes.has(n.toLowerCase()))) return false;
    if (requirements.excludeBrands.includes(fragrance.brand)) return false;
    if (
      requirements.concentration &&
      !fragrance.concentration.toLowerCase().includes(requirements.concentration)
    )
      return false;
    if (
      requirements.gender &&
      requirements.gender !== "Unisex" &&
      fragrance.gender !== requirements.gender &&
      fragrance.gender !== "Unisex"
    ) {
      return false;
    }
    if (requirements.houseTypes.length > 0) {
      const type = (fragrance.houseType ?? "").toLowerCase();
      if (!requirements.houseTypes.includes(type)) return false;
    }
    if (requirements.avoidSweet && groupStrength(fragrance, ATTRIBUTE_GROUPS.sweet) > 0.5) {
      return false;
    }
    if (requirements.brands.length > 0 && !requirements.brands.includes(fragrance.brand)) {
      return false;
    }
    return true;
  });

  const isSimilar = requirements.intent === "similar" && requirements.similarTo;
  if (isSimilar && requirements.similarTo) {
    const reference = requirements.similarTo;
    const items = hardFiltered
      .filter((f) => f.id !== reference.id)
      .map((f) => scoreSimilar(reference, f))
      .sort((a, b) => b.score - a.score)
      .slice(0, options.limit ?? 4);
    return { items, notices, followUp: null };
  }

  const seed = hashString(requirements.raw.trim().toLowerCase());
  const signals = [
    requirements.notes.length,
    requirements.accords.length,
    requirements.families.length,
    requirements.brands.length,
    requirements.seasons.length,
    requirements.occasions.length,
    requirements.budget !== null ? 1 : 0,
    requirements.gender !== null ? 1 : 0,
    requirements.concentration !== null ? 1 : 0,
    requirements.similarTo !== null ? 1 : 0,
  ].filter((count) => count > 0).length;
  // Weak input (one signal or none) is grouped into bands, so the stable hash
  // decides the order and two different messages do not repeat the same four.
  const weak = signals <= 1;
  const band = (score: number) => (weak ? Math.round(score / 10) * 10 : score);
  const scored = hardFiltered
    .map((fragrance) => scoreFragrance(fragrance, requirements, prefs))
    .map((item) => ({ item, tie: hashString(`${seed}:${item.fragrance.id}`) }))
    .sort((a, b) => band(b.item.score) - band(a.item.score) || a.tie - b.tie)
    .map((entry) => entry.item);

  const filtered = scored.filter((item) => item.score > 0);
  const items = (filtered.length > 0 ? filtered : scored).slice(0, options.limit ?? 6);

  if (filtered.length === 0 && scored.length === 0) {
    notices.push(
      "No catalogue entry passes every exclusion. Remove one exclusion to see options — Scentory will not override a hard constraint.",
    );
  }

  const followUp =
    requirements.notes.length === 0 &&
    requirements.accords.length === 0 &&
    requirements.families.length === 0
      ? "What should it feel like — dry and smoky, clean and citrusy, or warm and sweet?"
      : requirements.occasions.length === 0
        ? "Where will you wear it most: office, evening, or everyday?"
        : null;

  return { items, notices, followUp };
}

export function scoreFragrance(
  fragrance: Fragrance,
  requirements: Requirements,
  prefs: Preferences | null,
): ScoredFragrance {
  const notes = notesOf(fragrance);
  const lowerNotes = notes.map((note) => note.toLowerCase());
  const matchedNotes = requirements.notes.filter((note) =>
    lowerNotes.some((entry) => entry.includes(note.toLowerCase())),
  );

  const factors: { label: string; value: number; weight: number }[] = [];
  const matched: string[] = [...matchedNotes];

  if (requirements.notes.length > 0) {
    factors.push({
      label: "Notes",
      value: matchedNotes.length / requirements.notes.length,
      weight: ENGINE_WEIGHTS.notes,
    });
  }

  if (requirements.accords.length > 0) {
    const strengths = requirements.accords
      .map((accord) => groupStrength(fragrance, [accord]))
      .sort((a, b) => b - a)
      .slice(0, 2);
    factors.push({
      label: "Accords",
      value: strengths.reduce((a, b) => a + b, 0) / strengths.length,
      weight: ENGINE_WEIGHTS.accords,
    });
    fragrance.accords
      .filter((accord) => requirements.accords.includes(accord.name))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .forEach((accord) => matched.push(`${accord.name} ${accord.weight}`));
  }

  if (prefs && (prefs.families.length || prefs.notes.length || prefs.accords.length)) {
    let possible = 0;
    let hits = 0;
    if (prefs.families.length) {
      possible += 1;
      if (prefs.families.includes(fragrance.family)) {
        hits += 1;
        matched.push(`${fragrance.family} family (your profile)`);
      }
    }
    if (prefs.notes.length) {
      possible += 1;
      hits += prefs.notes.some((note) => lowerNotes.includes(note.toLowerCase())) ? 1 : 0;
    }
    if (prefs.accords.length) {
      possible += 1;
      hits += prefs.accords.some((accord) =>
        fragrance.accords.some((entry) => entry.name === accord),
      )
        ? 1
        : 0;
    }
    if (prefs.concentration) {
      possible += 1;
      if (fragrance.concentration === prefs.concentration) {
        hits += 1;
      }
    }
    factors.push({
      label: "Your profile",
      value: possible ? hits / possible : 0,
      weight: ENGINE_WEIGHTS.profile,
    });
  }

  if (requirements.families.length > 0) {
    const matchesFamily = requirements.families.includes(fragrance.family);
    factors.push({
      label: "Family",
      value: matchesFamily ? 1 : 0.15,
      weight: ENGINE_WEIGHTS.family,
    });
    if (matchesFamily) matched.push(fragrance.family);
  }

  const seasons = seasonFit(fragrance);
  const occasions = occasionFit(fragrance);

  if (requirements.seasons.length > 0 || requirements.occasions.length > 0) {
    const values: number[] = [];
    for (const season of requirements.seasons) {
      const entry = seasons.find((s) => s.season === season);
      if (entry) values.push(entry.fit);
    }
    for (const occasion of requirements.occasions) {
      const entry = occasions.find((o) => o.occasion === occasion);
      if (entry) values.push(entry.fit);
    }
    factors.push({
      label: "Season and occasion",
      value: values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0.5,
      weight: ENGINE_WEIGHTS.context,
    });
  }

  if (prefs && prefs.likedIds.includes(fragrance.id)) {
    matched.push("On your liked list");
  }

  const totalWeight = factors.reduce((sum, factor) => sum + factor.weight, 0);
  const score = totalWeight
    ? Math.round(
        (factors.reduce((sum, factor) => sum + factor.value * factor.weight, 0) /
          totalWeight) *
          100,
      )
    : 50;

  return {
    fragrance,
    score,
    factors,
    matched: unique(matched),
    notesMissed: requirements.notes.filter((note) => !matchedNotes.includes(note)),
    seasonFit: seasons,
    occasions,
  };
}

export function explain(item: ScoredFragrance, requirements: Requirements) {
  const { fragrance, matched } = item;
  const reasons: string[] = [];
  const drawbacks: string[] = [];
  const topAccord = [...fragrance.accords].sort((a, b) => b.weight - a.weight)[0];
  const bestSeason = [...item.seasonFit].sort((a, b) => b.fit - a.fit)[0];

  if (requirements.intent === "similar" && requirements.similarTo) {
    const reference = requirements.similarTo;
    const shared = fragrance.accords
      .filter((a) => reference.accords.some((b) => b.name === a.name))
      .map((a) => a.name)
      .slice(0, 2);
    reasons.push(
      `Shares ${shared.length > 0 ? shared.join(" and ") : "a similar accord base"} with ${reference.name}, while ${fragrance.notes.top[0].toLowerCase()} keeps the opening its own.`,
    );
  }

  if (requirements.notes.length > 0) {
    const presentNotes = requirements.notes.filter((note) =>
      [...fragrance.notes.top, ...fragrance.notes.heart, ...fragrance.notes.base]
        .map((entry) => entry.toLowerCase())
        .some((entry) => entry.includes(note.toLowerCase())),
    );
    if (presentNotes.length > 0) {
      reasons.push(`Notes you asked for: ${presentNotes.join(", ")}.`);
    }
  }

  if (requirements.accords.length > 0) {
    const present = fragrance.accords
      .filter((accord) => requirements.accords.includes(accord.name))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3);
    if (present.length > 0) {
      reasons.push(
        `Requested accords present: ${present
          .map((accord) => `${accord.name.toLowerCase()} ${accord.weight}`)
          .join(", ")}.`,
      );
    }
  }

  if (requirements.families.includes(fragrance.family)) {
    reasons.push(`Sits in the ${fragrance.family} family you named.`);
  }

  if (requirements.seasons.length > 0 && bestSeason) {
    const tagged = (fragrance.seasons ?? []).filter((season) =>
      requirements.seasons.includes(season.toLowerCase()),
    );
    if (tagged.length > 0) {
      reasons.push(`The catalogue tags it for ${tagged.join(" and ")}.`);
    } else {
      reasons.push(
        `Its accords lean ${bestSeason.season} (${Math.round(bestSeason.fit * 100)}% seasonal weight).`,
      );
    }
  }

  if (requirements.occasions.length > 0) {
    const best = [...item.occasions].sort((a, b) => b.fit - a.fit)[0];
    reasons.push(
      `Reads best for ${best.occasion} among its derived occasions (${Math.round(best.fit * 100)}%).`,
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      `Defined by ${topAccord.name.toLowerCase()} (${topAccord.weight}%) over ${fragrance.notes.base.slice(0, 2).join(" and ").toLowerCase()}.`,
    );
  }

  if (requirements.seasons.length > 0 && bestSeason) {
    const asked = item.seasonFit.filter((s) => requirements.seasons.includes(s.season));
    if (asked.length && Math.max(...asked.map((s) => s.fit)) < 0.4) {
      drawbacks.push(
        `Weighted toward ${bestSeason.season}, so ${requirements.seasons.join(" and ")} is not its strongest reading.`,
      );
    }
  }

  if (groupStrength(fragrance, ATTRIBUTE_GROUPS.sweet) > 0.45 && !requirements.avoidSweet) {
    if (requirements.raw.toLowerCase().includes("dry")) {
      drawbacks.push("Carries a sweet base, which pulls against the dry direction.");
    }
  }

  if (requirements.accords.length > 0 && !requirements.accords.includes(topAccord.name)) {
    drawbacks.push(
      `Its dominant accord is ${topAccord.name.toLowerCase()}, not ${requirements.accords[0].toLowerCase()}.`,
    );
  }

  return { reasons, drawbacks };
}
