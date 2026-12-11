import { GoogleGenAI } from "@google/genai";
import type { ConsultPick, ConsultTurn } from "./consult";
import type { Classification } from "./consult";

/**
 * Gemini is the consultant's brain when a server-side key exists. It only
 * classifies the request and ranks a shortlist that code already filtered.
 * Nothing here runs in the browser, and the key never leaves the server.
 */

const KEY = process.env.GEMINI_API_KEY;
const MODEL =
  process.env.GEMINI_CONSULT_MODEL ||
  process.env.GEMINI_FAST_MODEL ||
  "gemini-3.5-flash-lite";
const TIMEOUT_MS = 20_000;

export function geminiAvailable(): boolean {
  return Boolean(KEY);
}

export function consultModel(): string {
  return MODEL;
}

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!client) client = new GoogleGenAI({ apiKey: KEY });
  return client;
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

/**
 * A 429 or 503 is temporary. Read the wait that Google suggests, cap it, and
 * try once more. Anything else (bad model, bad key, bad JSON) goes straight out
 * so the caller can fall back at once.
 */
function retryDelayMs(error: unknown): number | null {
  const text = error instanceof Error ? error.message : String(error);
  if (!/"code":\s*(429|503)|RESOURCE_EXHAUSTED|UNAVAILABLE/.test(text)) return null;
  const seconds = text.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/)?.[1];
  const wait = seconds ? Math.ceil(Number(seconds) * 1000) : 1500;
  return Math.min(4000, Math.max(500, wait));
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function askOnce(system: string, prompt: string, schema: unknown): Promise<unknown> {
  const response = await withTimeout(
    getClient().models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        temperature: 0.3,
        maxOutputTokens: 1400,
      },
    }),
    TIMEOUT_MS,
  );
  return parseJson(response.text);
}

async function ask(system: string, prompt: string, schema: unknown): Promise<unknown> {
  try {
    return await askOnce(system, prompt, schema);
  } catch (error) {
    const wait = retryDelayMs(error);
    if (wait === null) throw error;
    await sleep(wait);
    return askOnce(system, prompt, schema);
  }
}

const CLASSIFICATION_SCHEMA = {
  type: "object",
  properties: {
    notes: { type: "array", items: { type: "string" } },
    excludeNotes: { type: "array", items: { type: "string" } },
    accords: { type: "array", items: { type: "string" } },
    excludeAccords: { type: "array", items: { type: "string" } },
    families: { type: "array", items: { type: "string" } },
    seasons: { type: "array", items: { type: "string" } },
    occasions: { type: "array", items: { type: "string" } },
    gender: { type: "string" },
    concentration: { type: "string" },
    maxBudgetSar: { type: "number" },
    region: { type: "string" },
    brands: { type: "array", items: { type: "string" } },
    wishes: { type: "string" },
    needsFollowUp: { type: "boolean" },
    followUpQuestion: { type: "string" },
    avoidSweet: { type: "boolean" },
  },
  required: [
    "notes",
    "excludeNotes",
    "accords",
    "excludeAccords",
    "families",
    "seasons",
    "occasions",
    "gender",
    "concentration",
    "maxBudgetSar",
    "region",
    "brands",
    "wishes",
    "needsFollowUp",
    "followUpQuestion",
    "avoidSweet",
  ],
};

const CLASSIFICATION_PROMPT = `Turn the customer's fragrance request into one strict JSON object.
Use only these season words: winter, spring, summer, autumn.
Use only these occasion words: office, evening, date, daily, formal, summer, gym.
Use exact fragrance house names for brands, for example "Lattafa", "Armaf", "Amouage".
Rules:
- "not sweet", "no sugar", "nothing gourmand" means excludeAccords: ["Sweet"] and avoidSweet: true.
- "no vanilla" means excludeNotes: ["vanilla"].
- "Arab house", "Gulf house", "middle eastern" means region: "middle-eastern".
- A SAR price limit goes in maxBudgetSar as a number. Other currencies are not converted; leave 0.
- gender is "Men", "Women", "Unisex" or "".
- concentration is one of "Eau de Parfum", "Eau de Toilette", "Extrait de Parfum", "Eau de Cologne", "Parfum" or "".
- wishes is one short sentence in the customer's own terms.
- If the request names nothing rankable (no note, accord, family, house, season, occasion, budget or gender), set needsFollowUp true and write one short question in followUpQuestion that offers three directions. Otherwise needsFollowUp is false and followUpQuestion is "".
- Do not invent notes, houses or facts.`;

export async function classifyRequest(
  message: string,
  history: ConsultTurn[],
): Promise<unknown> {
  const conversation = history
    .slice(-6)
    .map((turn) => `${turn.role}: ${turn.content}`)
    .join("\n");
  const prompt = `Conversation so far:\n${conversation || "(new conversation)"}\n\nNew message: ${message}`;
  return ask(CLASSIFICATION_PROMPT, prompt, CLASSIFICATION_SCHEMA);
}

const SELECTION_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    picks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          reason: { type: "string" },
          drawback: { type: "string" },
        },
        required: ["id", "reason", "drawback"],
      },
    },
  },
  required: ["summary", "picks"],
};

const SELECTION_PROMPT = `You are Scentory's fragrance consultant.
You get a customer request and a shortlist that application code already filtered. You choose 3 to 5 perfumes from that shortlist only.
Rules:
- Every pick id MUST be an id from the shortlist. Never invent a perfume or an id.
- Rank the picks for this customer, best first.
- reason: ONE plain sentence that ties the perfume to the customer's own words (season, occasion, house, notes, budget). No hype, no performance claims.
- drawback: ONE honest sentence from the catalogue record (a strong accord, a season that does not fit, a price above the wish, a shared note they dislike). If nothing is wrong, say the closest limitation.
- summary: one short sentence about the selection.
- If the request is a follow-up such as "more like the second one", use the conversation to know which perfume that was.
- Respect every exclusion. Do not choose a scent the request rules out.
Return JSON only.`;

export async function selectFromShortlist(
  message: string,
  history: ConsultTurn[],
  classification: Classification,
  shortlist: unknown,
  corrective = false,
): Promise<unknown> {
  const conversation = history
    .slice(-6)
    .map((turn) => `${turn.role}: ${turn.content}`)
    .join("\n");
  const prompt = [
    `Conversation so far:\n${conversation || "(new conversation)"}`,
    `New message: ${message}`,
    `Parsed request: ${JSON.stringify(classification)}`,
    `Shortlist: ${JSON.stringify(shortlist)}`,
    corrective
      ? "Your last answer was empty or used an id outside the shortlist. Return valid JSON with 3 to 5 picks from the shortlist."
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  return ask(SELECTION_PROMPT, prompt, SELECTION_SCHEMA);
}

export function picksFrom(value: unknown): {
  summary: string;
  picks: ConsultPick[];
} | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.picks)) return null;
  const picks = record.picks
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const pick = entry as Record<string, unknown>;
      const id = typeof pick.id === "string" ? pick.id.trim() : "";
      const reason = typeof pick.reason === "string" ? pick.reason.trim() : "";
      const drawback = typeof pick.drawback === "string" ? pick.drawback.trim() : "";
      if (!id || !reason || !drawback) return null;
      return { id, reason, drawback };
    })
    .filter((pick): pick is ConsultPick => Boolean(pick));
  return {
    summary: typeof record.summary === "string" ? record.summary.trim() : "",
    picks,
  };
}
