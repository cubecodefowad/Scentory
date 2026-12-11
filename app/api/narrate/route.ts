import { NextResponse } from "next/server";

export const runtime = "nodejs";

type Item = {
  id: string;
  name: string;
  brand: string;
  family: string;
  notes: string[];
  accords: { name: string; weight: number }[];
  score: number;
  matched: string[];
};

type Body = { message: string; items: Item[]; intent?: string };

/**
 * Optional narration layer. The ranking and every fact come from the request
 * payload; this route only writes connective language. Without a key, the
 * client uses its own grounded templates.
 */
export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ mode: "local", summary: null }, { status: 400 });
  }

  if (!key || body.items.length === 0) {
    return NextResponse.json({ mode: "local", summary: null });
  }

  const model = process.env.GEMINI_FAST_MODEL ?? "gemini-3.5-flash-lite";
  const record = body.items
    .map(
      (item, index) =>
        `${index + 1}. ${item.brand} — ${item.name} (${item.family}); accords: ${item.accords
          .map((a) => `${a.name} ${a.weight}%`)
          .join(", ")}; notes: ${item.notes.join(", ")}; match ${item.score}%; matched: ${
          item.matched.join(", ") || "none"
        }`,
    )
    .join("\n");

  const prompt = `You are the Scentory consultant. Write two short sentences (maximum 45 words total) that introduce the list below.

Rules:
- Use only the catalogue records given. Do not name any other fragrance.
- Do not invent notes, performance, longevity, prices, reviews or ratings.
- Do not promise how a fragrance will perform on skin.
- Speak plainly and warmly, in British English. No exclamation marks.

User request: ${body.message}

Catalogue records retrieved and ranked by the Scentory engine:
${record}

Write the introduction only.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 160 },
        }),
        signal: AbortSignal.timeout(9000),
      },
    );
    if (!response.ok) {
      return NextResponse.json({ mode: "local", summary: null });
    }
    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join(" ")
      .trim();
    if (!text) return NextResponse.json({ mode: "local", summary: null });
    return NextResponse.json({ mode: "gemini", summary: text, model });
  } catch {
    return NextResponse.json({ mode: "local", summary: null });
  }
}
