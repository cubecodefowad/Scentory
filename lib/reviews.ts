import type { Review } from "./types";

/**
 * Review maths and the local (no-key) summary. Everything here is computed
 * from real rows: no rating, sentiment or quote is invented. A theme only
 * appears when at least one review supports it.
 */

export type ReviewSummary = {
  count: number;
  average: number | null;
  /** Counts for 1 star .. 5 stars. */
  distribution: number[];
};

export type Sentiment = "positive" | "mixed" | "negative";

export type InsightTheme = {
  key: string;
  label: string;
  sentiment: Sentiment;
  mentions: number;
  quote: string | null;
};

export type ReviewInsight = {
  mode: "gemini" | "local" | "none";
  basis: number;
  themes: InsightTheme[];
};

export function summariseReviews(reviews: Review[]): ReviewSummary {
  const distribution = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const review of reviews) {
    if (!Number.isFinite(review.rating)) continue;
    const rating = Math.min(5, Math.max(1, Math.round(review.rating)));
    distribution[rating - 1] += 1;
    sum += rating;
  }
  const count = distribution.reduce((total, value) => total + value, 0);
  return {
    count,
    average: count > 0 ? sum / count : null,
    distribution,
  };
}

export function formatAverage(average: number | null): string {
  if (average === null) return "";
  return average.toFixed(1);
}

function normalise(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function sentenceWith(text: string, pattern: RegExp): string | null {
  if (!text) return null;
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const hit = sentences.find((sentence) => pattern.test(sentence));
  if (!hit) return null;
  return hit.slice(0, 160);
}

function sentimentForAverage(values: number[]): Sentiment {
  if (values.length === 0) return "mixed";
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (average >= 3.8) return "positive";
  if (average <= 2.4) return "negative";
  return "mixed";
}

function numericTheme(
  reviews: Review[],
  key: "longevity" | "projection" | "sillage",
  label: string,
  words: RegExp,
): InsightTheme | null {
  const values: number[] = [];
  for (const review of reviews) {
    const value = review[key];
    if (typeof value === "number" && value >= 1 && value <= 5) values.push(value);
  }
  if (values.length === 0) return null;

  let quote: string | null = null;
  for (const review of reviews) {
    const sentence = sentenceWith(review.text, words);
    if (sentence) {
      quote = sentence;
      break;
    }
  }

  return {
    key,
    label,
    sentiment: sentimentForAverage(values),
    mentions: values.length,
    quote,
  };
}

function wordTheme(
  reviews: Review[],
  key: string,
  label: string,
  words: RegExp,
): InsightTheme | null {
  const matching = reviews.filter((review) => words.test(review.text));
  if (matching.length === 0) return null;

  let quote: string | null = null;
  for (const review of matching) {
    const sentence = sentenceWith(review.text, words);
    if (sentence) {
      quote = sentence;
      break;
    }
  }

  return {
    key,
    label,
    sentiment: sentimentForAverage(matching.map((review) => review.rating)),
    mentions: matching.length,
    quote,
  };
}

function occasionTheme(reviews: Review[]): InsightTheme | null {
  const words =
    /office|work|wedding|evening|night|date|summer|winter|day|daily|gym|occasion|wear/i;
  const matching = reviews.filter(
    (review) => Boolean(review.occasion.trim()) || words.test(review.text),
  );
  if (matching.length === 0) return null;

  let quote: string | null = null;
  for (const review of matching) {
    const sentence = sentenceWith(review.text, words);
    if (sentence) {
      quote = sentence;
      break;
    }
  }

  return {
    key: "occasion",
    label: "Occasion fit",
    sentiment: sentimentForAverage(matching.map((review) => review.rating)),
    mentions: matching.length,
    quote,
  };
}

function valueTheme(reviews: Review[]): InsightTheme | null {
  const words = /price|value|worth|expensive|cheap|budget|cost|buy again|repurchase/i;
  const matching = reviews.filter(
    (review) => review.wouldBuyAgain === true || words.test(review.text),
  );
  if (matching.length === 0) return null;

  let quote: string | null = null;
  for (const review of matching) {
    const sentence = sentenceWith(review.text, words);
    if (sentence) {
      quote = sentence;
      break;
    }
  }

  const positive = matching.filter((review) => review.wouldBuyAgain === true).length;
  const negative = matching.filter((review) => review.wouldBuyAgain === false).length;
  const sentiment: Sentiment =
    positive > negative ? "positive" : negative > positive ? "negative" : "mixed";

  return {
    key: "value",
    label: "Value",
    sentiment,
    mentions: matching.length,
    quote,
  };
}

/** Simple rules over the real numbers and words. Used when Gemini is absent. */
export function localInsight(reviews: Review[]): ReviewInsight {
  const basis = reviews.length;
  if (basis < 3) {
    return { mode: "none", basis, themes: [] };
  }

  const candidates = [
    numericTheme(reviews, "longevity", "Longevity", /last|lasting|longevity|hours|all day/i),
    numericTheme(reviews, "projection", "Projection", /project|projection|trail|beast|strong/i),
    numericTheme(reviews, "sillage", "Sillage", /sillage|trail|cloud|room|smell/i),
    wordTheme(reviews, "sweetness", "Sweetness", /sweet|sugar|vanilla|gourmand|caramel/i),
    wordTheme(reviews, "compliments", "Compliments", /compliment|complimented|asked|noticed/i),
    occasionTheme(reviews),
    valueTheme(reviews),
  ].filter((theme): theme is InsightTheme => theme !== null);

  candidates.sort((a, b) => b.mentions - a.mentions);
  return { mode: "local", basis, themes: candidates.slice(0, 4) };
}

/**
 * Keep only Gemini themes that cite a quote that really appears in a review.
 * Any theme with a made-up quote is dropped.
 */
export function validThemes(value: unknown, reviews: Review[], basis: number): InsightTheme[] {
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.themes)) return [];

  const texts = reviews.map((review) => normalise(review.text).toLowerCase());
  const themes: InsightTheme[] = [];

  for (const entry of record.themes) {
    if (!entry || typeof entry !== "object") continue;
    const theme = entry as Record<string, unknown>;
    const label = typeof theme.label === "string" ? normalise(theme.label).slice(0, 40) : "";
    const quote = typeof theme.quote === "string" ? normalise(theme.quote) : "";
    const mentions = Number(theme.mentions);
    const sentiment =
      theme.sentiment === "positive" || theme.sentiment === "negative"
        ? theme.sentiment
        : "mixed";
    if (!label || !quote) continue;
    const needle = quote.toLowerCase();
    if (!texts.some((text) => text.includes(needle))) continue;
    themes.push({
      key: typeof theme.key === "string" ? theme.key.slice(0, 24) : label.toLowerCase(),
      label,
      sentiment,
      mentions: Number.isFinite(mentions)
        ? Math.min(basis, Math.max(1, Math.round(mentions)))
        : 1,
      quote,
    });
    if (themes.length >= 4) break;
  }

  return themes;
}
