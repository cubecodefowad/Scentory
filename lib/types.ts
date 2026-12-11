export type Accord = { name: string; weight: number };

export type NoteLayers = {
  top: string[];
  heart: string[];
  base: string[];
};

export type Fragrance = {
  id: string;
  name: string;
  brand: string;
  concentration: string;
  year: number;
  perfumer: string | null;
  family: string;
  gender: string;
  description: string;
  notes: NoteLayers;
  accords: Accord[];
  /** Catalogue season tags, lower-case, when the source gives them. */
  seasons?: string[];
  /** Catalogue occasion tags, lower-case, when the source gives them. */
  occasions?: string[];
  /** Free style words from the source, e.g. sweet, gourmand, spicy. */
  styles?: string[];
  houseCountry?: string | null;
  houseType?: string | null;
  /** A real shop price in SAR, when a source supplies one. */
  priceSar?: number | null;
};

export type CatalogueMeta = {
  name: string;
  sourceVersion: string;
  note: string;
  source?: string;
  sourceUrl?: string;
  credit?: string;
  licence?: string;
  importedAt?: string;
  count?: number;
  arabCount?: number;
};

export type Ownership = {
  id: string;
  fragranceId: string;
  bottleSize: number | null;
  quantity: number;
  remaining: number | null;
  purchaseDate: string | null;
  price: number | null;
  currency: string;
  retailer: string;
  batchCode: string;
  status: "In rotation" | "Finished" | "Sold" | "Gifted";
  rating: number | null;
  notes: string;
  shelf: string | null;
  createdAt: string;
};

export type WishlistItem = {
  id: string;
  fragranceId: string;
  priority: "High" | "Medium" | "Low";
  targetPrice: number | null;
  currency: string;
  notes: string;
  createdAt: string;
};

export type JournalFragrance = {
  fragranceId: string;
  sprays: number | null;
  performance: string;
};

export type JournalEntry = {
  id: string;
  date: string;
  occasion: string;
  weather: string;
  notes: string;
  items: JournalFragrance[];
  createdAt: string;
};

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  cards?: Recommendation[];
  /** Who chose the cards: Gemini or the built-in local engine. */
  engine?: "gemini" | "local";
};

export type Conversation = {
  id: string;
  title: string;
  createdAt: string;
  messages: Message[];
};

export type Recommendation = {
  fragranceId: string;
  score: number;
  matched: string[];
  reasons: string[];
  drawbacks: string[];
};

export type Preferences = {
  families: string[];
  notes: string[];
  accords: string[];
  dislikedNotes: string[];
  dislikedAccords: string[];
  dislikedFamilies: string[];
  excludedBrands: string[];
  concentration: string | null;
  budget: number | null;
  currency: string;
  city: string;
  personalisation: boolean;
  newsletter: boolean;
  likedIds: string[];
  dislikedIds: string[];
};

export type Requirements = {
  intent:
    | "recommendation"
    | "similar"
    | "comparison"
    | "layering"
    | "question";
  raw: string;
  notes: string[];
  accords: string[];
  families: string[];
  brands: string[];
  excludeNotes: string[];
  excludeAccords: string[];
  excludeFamilies: string[];
  excludeBrands: string[];
  seasons: string[];
  occasions: string[];
  budget: number | null;
  currency: string | null;
  gender: string | null;
  concentration: string | null;
  /** House types such as "middle-eastern", parsed from "Arab house". */
  houseTypes: string[];
  similarTo: Fragrance | null;
  avoidSweet: boolean;
  unmatched: string[];
};

export type ScoredFragrance = {
  fragrance: Fragrance;
  score: number;
  factors: { label: string; value: number; weight: number }[];
  matched: string[];
  notesMissed: string[];
  seasonFit: { season: string; fit: number }[];
  occasions: { occasion: string; fit: number }[];
};

/** A review written in the app. Only real user reviews live here. */
export type Review = {
  id: string;
  userId: string;
  fragranceId: string;
  rating: number;
  longevity: number | null;
  projection: number | null;
  sillage: number | null;
  wouldBuyAgain: boolean | null;
  occasion: string;
  text: string;
  createdAt: string;
  updatedAt: string;
};

/** A review from a licensed external dataset. Empty until a licence is agreed. */
export type ExternalReview = {
  id: string;
  fragranceId: string;
  source: string;
  rating: number | null;
  text: string;
};
