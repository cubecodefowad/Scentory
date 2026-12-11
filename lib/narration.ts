import type { Recommendation, Requirements } from "./types";

export function composeIntro(
  requirements: Requirements,
  recommendations: Recommendation[],
  notices: string[],
): string {
  if (recommendations.length === 0) {
    return notices.length > 0
      ? "Nothing in the catalogue clears every constraint you set. I will not override an exclusion, so remove one and I will look again."
      : "I could not find a catalogue record that matches that request. Try naming a note, an accord, a season or a house.";
  }

  const parts: string[] = [];

  if (requirements.intent === "similar" && requirements.similarTo) {
    parts.push(
      `Closest to ${requirements.similarTo.name} by shared accords and notes, from ${recommendations.length} candidates that also pass your exclusions.`,
    );
  } else if (requirements.avoidSweet) {
    parts.push(
      `I removed every entry whose sweet accords dominate, then ranked the rest against your request. ${recommendations.length} remain.`,
    );
  } else {
    parts.push(
      `I filtered the catalogue by your hard constraints, then ranked what was left on notes, accords, family and season. ${recommendations.length} ${recommendations.length === 1 ? "entry fits" : "entries fit"}.`,
    );
  }

  const named = Array.from(
    new Set([
      ...requirements.notes.map((note) => note.toLowerCase()),
      ...requirements.accords.map((accord) => accord.toLowerCase()),
    ]),
  ).slice(0, 3);
  if (named.length > 0) {
    parts.push(`Matching on ${named.join(", ")}.`);
  } else if (requirements.families.length > 0) {
    parts.push(`Matching the ${requirements.families.join(" and ").toLowerCase()} family.`);
  }

  return parts.join(" ");
}

/** Chips for the one question asked when the message names nothing rankable. */
export function clarifyChips(): string[] {
  return ["Dry and smoky", "Clean and citrusy", "Warm and sweet", "Fresh and green"];
}

export function followUpChips(requirements: Requirements): string[] {
  const chips = ["Make it cheaper", "More versatile", "Less sweet", "Something warmer"];
  if (requirements.seasons.length === 0) chips.unshift("For winter evenings");
  return chips.slice(0, 4);
}

export function constraintSummary(requirements: Requirements): string[] {
  const lines: string[] = [];
  if (requirements.avoidSweet) lines.push("No dominant sweet accords");
  if (requirements.excludeNotes.length)
    lines.push(`Without ${requirements.excludeNotes.join(", ").toLowerCase()}`);
  if (requirements.excludeAccords.length)
    lines.push(`No ${requirements.excludeAccords.join(", ").toLowerCase()}`);
  if (requirements.families.length)
    lines.push(`${requirements.families.join(" / ")} family`);
  if (requirements.seasons.length) lines.push(`Season: ${requirements.seasons.join(", ")}`);
  if (requirements.occasions.length) lines.push(`Occasion: ${requirements.occasions.join(", ")}`);
  if (requirements.gender) lines.push(`Cut: ${requirements.gender}`);
  if (requirements.houseTypes.includes("middle-eastern"))
    lines.push("Arab or Gulf house");
  return lines;
}
