import type { CSSProperties } from "react";
import type { Accord } from "./types";

const ACCORD_COLOURS: Record<string, string> = {
  Citrus: "#C9A94E",
  Fresh: "#7BA79A",
  Aquatic: "#6E93A6",
  Green: "#7C9467",
  Aromatic: "#8FA07A",
  Floral: "#C08CA0",
  Rose: "#B4697A",
  Fruity: "#C57A5E",
  Powdery: "#B9A5B4",
  Woody: "#9A7448",
  Sandalwood: "#B08A5E",
  Patchouli: "#6F6A4B",
  Mossy: "#6E7C54",
  Earthy: "#7A6753",
  Mineral: "#8C949A",
  Smoky: "#6B5F55",
  Incense: "#8A7B68",
  Tobacco: "#8B5F3D",
  Leather: "#7B5238",
  Amber: "#B07A3F",
  Resinous: "#9C7040",
  Balsamic: "#8E6A4E",
  Vanilla: "#C8AC83",
  Sweet: "#C58F73",
  Gourmand: "#B47E5C",
  Boozy: "#96684A",
  Cinnamon: "#A9613F",
  "Warm Spicy": "#B06B4A",
  "Fresh Spicy": "#B38A55",
  Spicy: "#A85E45",
  Honey: "#C29A4E",
  Coconut: "#C9BFA8",
  Musky: "#A99C8F",
  Animalic: "#8B7566",
  Oud: "#5E5049",
};

export function accordColour(name: string): string {
  if (ACCORD_COLOURS[name]) return ACCORD_COLOURS[name];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % 360;
  }
  return `hsl(${hash} 26% 52%)`;
}

export const ACCORD_NAMES = Object.keys(ACCORD_COLOURS);

/**
 * Neutral tile behind a bottle or thumbnail. Accord colour is reserved for the
 * ribbon, where it stays a small data mark.
 */
export function wellStyle(_accords: Accord[]): CSSProperties {
  return { backgroundColor: "var(--fill)" };
}

/** The accord ribbon: weighted bars, widest first. */
export function ribbonSegments(accords: Accord[], count = 5) {
  return [...accords]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, count)
    .map((accord) => ({ ...accord, colour: accordColour(accord.name) }));
}
