import { NextResponse } from "next/server";
import { getExternalReviews } from "@/lib/external-reviews";
import { guardAiRequest } from "@/lib/rate-limit";
import { getServerSupabase } from "@/lib/supabase/server";
import {
  localInsight,
  validThemes,
  type InsightTheme,
  type ReviewInsight,
} from "@/lib/reviews";
import type { Review } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const KEY = process.env.GEMINI_API_KEY;
const MODEL =
  process.env.GEMINI_CONSULT_MODEL ||
  process.env.GEMINI_FAST_MODEL ||
  "gemini-3.5-flash-lite";
const TIMEOUT_MS = 20_000;

/** Cache per fragrance and review count, so page loads do not call Gemini. */
const cache = new Map<string, ReviewInsight>();

function readReviews(value: unknown): Review[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 60)
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const row = entry as Record<string, unknown>;
      const rating = Number(row.rating);
      const fragranceId = typeof row.fragranceId === "string" ? row.fragranceId : "";
      if (!fragranceId || !Number.isFinite(rating) || rating < 1 || rating > 5) return null;
      const metric = (key: string): number | null => {
        const value = Number(row[key]);
        return Number.isFinite(value) && value >= 1 && value <= 5 ? Math.round(value) : null;
      };
      return {
        id: typeof row.id === "string" ? row.id : "review",
        userId: typeof row.userId === "string" ? row.userId : "unknown",
        fragranceId,
        rating: Math.round(rating),
        longevity: metric("longevity"),
        projection: metric("projection"),
        sillage: metric("sillage"),
        wouldBuyAgain:
          row.wouldBuyAgain === true ? true : row.wouldBuyAgain === false ? false : null,
        occasion: typeof row.occasion === "string" ? row.occasion.slice(0, 80) : "",
        text: typeof row.text === "string" ? row.text.slice(0, 1500) : "",
        createdAt: typeof row.createdAt === "string" ? row.createdAt : "",
        updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : "",
      };
    })
    .filter((review): review is Review => review !== null);
}

function cacheKey(fragranceId: string, reviews: Review[]): string {
  let hash = 0;
  for (const review of reviews) {
    const value = `${review.id}:${review.rating}:${review.updatedAt}`;
    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) | 0;
    }
  }
  return `${fragranceId}:${reviews.length}:${hash}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Gemini timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function parseJson(value: string | undefined): unknown {
  if (!value) return null;
  const trimmed = value.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1));
  } catch {
    return null;
  }
}

const SCHEMA = {
  type: "object",
  properties: {
    themes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: { type: "string" },
          label: { type: "string" },
          sentiment: { type: "string" },
          mentions: { type: "number" },
          quote: { type: "string" },
        },
        required: ["key", "label", "sentiment", "mentions", "quote"],
      },
    },
  },
  required: ["themes"],
};

const PROMPT = `You summarise real fragrance reviews. Use only the reviews in the input.
Rules:
- Return 1 to 4 themes that at least one review supports. Allowed keys: longevity, projection, sillage, sweetness, value, occasion, compliments, other.
- label: 2 to 4 plain words, for example "Long life" or "Office friendly".
- sentiment: "positive", "mixed" or "negative", based on what the reviews say.
- mentions: how many reviews mention this theme.
- quote: copy one short sentence or phrase EXACTLY from a review text, at most 120 characters. Never write a new sentence and never paraphrase. If no exact quote exists, do not return that theme.
- Do not invent ratings, strengths, notes or opinions. Do not use outside knowledge.
- If the reviews conflict, use "mixed".
Return JSON only.`;

async function geminiThemes(
  fragranceId: string,
  reviews: Review[],
  basis: number,
): Promise<InsightTheme[] | null> {
  if (!KEY) return null;
  const { GoogleGenAI } = await import("@google/genai");
  const client = new GoogleGenAI({ apiKey: KEY });
  const response = await withTimeout(
    client.models.generateContent({
      model: MODEL,
      contents: `Fragrance id: ${fragranceId}\nReviews: ${JSON.stringify(
        reviews.map((review) => ({
          id: review.id,
          rating: review.rating,
          longevity: review.longevity,
          projection: review.projection,
          sillage: review.sillage,
          wouldBuyAgain: review.wouldBuyAgain,
          occasion: review.occasion,
          text: review.text,
        })),
      )}`,
      config: {
        systemInstruction: PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: SCHEMA,
        temperature: 0.2,
        maxOutputTokens: 900,
      },
    }),
    TIMEOUT_MS,
  );
  const themes = validThemes(parseJson(response.text), reviews, basis);
  return themes.length > 0 ? themes : null;
}

export async function POST(request: Request) {
  let userId: string | null = null;
  try {
    const supabase = await getServerSupabase();
    const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
    userId = data.user?.id ?? null;
  } catch {
    /* No session: the IP limit still applies. */
  }
  const limited = guardAiRequest(request, userId);
  if (limited) return limited;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const fragranceId =
    typeof body?.fragranceId === "string" ? body.fragranceId.slice(0, 120) : "";
  const reviews = readReviews(body?.reviews);
  const external = await getExternalReviews(fragranceId);
  const inputs: Review[] = [
    ...reviews,
    ...external.map((review) => ({
      id: review.id,
      userId: `external:${review.source}`,
      fragranceId: review.fragranceId,
      rating: review.rating ?? 3,
      longevity: null,
      projection: null,
      sillage: null,
      wouldBuyAgain: null,
      occasion: "",
      text: review.text,
      createdAt: "",
      updatedAt: "",
    })),
  ];

  if (inputs.length < 3) {
    return NextResponse.json({
      mode: "none",
      basis: inputs.length,
      themes: [],
      message: "Not enough reviews yet",
    });
  }

  const key = cacheKey(fragranceId, inputs);
  const cached = cache.get(key);
  if (cached) return NextResponse.json(cached);

  if (KEY) {
    try {
      const themes = await geminiThemes(fragranceId, inputs, inputs.length);
      if (themes) {
        const answer: ReviewInsight = { mode: "gemini", basis: inputs.length, themes };
        cache.set(key, answer);
        return NextResponse.json(answer);
      }
    } catch {
      /* Timeout, network or bad JSON: the local summary below stands. */
    }
  }

  const answer = localInsight(inputs);
  cache.set(key, answer);
  return NextResponse.json(answer);
}
