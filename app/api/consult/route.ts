import { NextResponse } from "next/server";
import {
  buildShortlist,
  cardsFromPicks,
  conversationText,
  localAnswer,
  normaliseClassification,
  requirementsFrom,
  shortlistPayload,
} from "@/lib/consult";
import type { ConsultTurn } from "@/lib/consult";
import {
  classifyRequest,
  geminiAvailable,
  picksFrom,
  selectFromShortlist,
} from "@/lib/gemini-consult";
import { clarifyChips, composeIntro, followUpChips } from "@/lib/narration";
import { guardAiRequest } from "@/lib/rate-limit";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Preferences } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function readHistory(value: unknown): ConsultTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (turn): turn is ConsultTurn =>
        Boolean(turn) &&
        typeof turn === "object" &&
        (turn as ConsultTurn).role !== undefined &&
        ((turn as ConsultTurn).role === "user" ||
          (turn as ConsultTurn).role === "assistant") &&
        typeof (turn as ConsultTurn).content === "string",
    )
    .slice(-6)
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, 800) }));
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
  const message =
    typeof body?.message === "string" ? body.message.trim().slice(0, 800) : "";
  const history = readHistory(body?.history);
  const prefs =
    body?.prefs && typeof body.prefs === "object" ? (body.prefs as Preferences) : null;
  const ownedIds = Array.isArray(body?.ownedIds)
    ? body.ownedIds.filter((id): id is string => typeof id === "string")
    : [];

  const fallback = () => NextResponse.json(localAnswer(message, history, prefs, ownedIds));

  if (!message) return fallback();
  // No key, or a key that cannot work: the local engine answers, labelled Local match.
  if (!geminiAvailable()) return fallback();

  try {
    const classified = await classifyRequest(message, history);
    if (!classified) return fallback();
    const classification = normaliseClassification(classified);

    if (classification.needsFollowUp && classification.followUpQuestion) {
      return NextResponse.json({
        mode: "gemini",
        intro: classification.followUpQuestion,
        cards: [],
        followUp: classification.followUpQuestion,
        chips: clarifyChips(),
        needsClarification: true,
      });
    }

    const requirements = requirementsFrom(
      classification,
      conversationText(message, history),
    );
    const shortlist = buildShortlist(classification, requirements, prefs, ownedIds);

    if (shortlist.length === 0) {
      return NextResponse.json({
        mode: "gemini",
        intro:
          "No perfume in the catalogue passes every rule you set. Remove one rule and I will look again.",
        cards: [],
        followUp: null,
        chips: followUpChips(requirements),
      });
    }

    const payload = shortlistPayload(shortlist);
    let result = picksFrom(
      await selectFromShortlist(message, history, classification, payload),
    );
    let cards = result
      ? cardsFromPicks(result.picks, shortlist, requirements, prefs)
      : [];

    // One retry when the answer is empty or uses ids outside the shortlist.
    if (cards.length < 3) {
      const retry = picksFrom(
        await selectFromShortlist(message, history, classification, payload, true),
      );
      if (retry) {
        const retryCards = cardsFromPicks(retry.picks, shortlist, requirements, prefs);
        if (retryCards.length > cards.length) {
          cards = retryCards;
          result = retry;
        }
      }
    }

    if (cards.length === 0) return fallback();

    return NextResponse.json({
      mode: "gemini",
      intro: result?.summary || composeIntro(requirements, cards, []),
      cards,
      followUp: null,
      chips: followUpChips(requirements),
    });
  } catch (error) {
    // Timeout, network error or bad JSON: never show an error to the user.
    console.warn(
      "consult: Gemini path failed, local match used:",
      error instanceof Error ? error.message : String(error),
    );
    return fallback();
  }
}
