import type { Fragrance } from "./types";

/**
 * Prices are a weak point of free fragrance data: no open source supplies a
 * shop price for each bottle. Scentory therefore shows a real `priceSar` when
 * one exists and otherwise an estimated retail range that is always labelled
 * "est. price". The estimate is derived only from house type and
 * concentration, never from a shop, a retailer feed or a review.
 */

const HOUSE_BANDS: Record<string, [number, number]> = {
  "middle-eastern": [110, 290],
  designer: [320, 680],
  niche: [650, 1450],
  indie: [260, 620],
  celebrity: [90, 220],
};

const FALLBACK_BAND: [number, number] = [200, 520];

const CONCENTRATION_FACTOR: Record<string, number> = {
  "Eau de Cologne": 0.6,
  "Eau de Toilette": 0.8,
  "Eau de Parfum": 1,
  "Extrait de Parfum": 1.5,
  Parfum: 1.35,
  "Attar Oil": 0.55,
};

export type PriceView = {
  /** A real price, when the catalogue has one. */
  priceSar: number | null;
  minSar: number | null;
  maxSar: number | null;
  estimated: boolean;
  /** Ready to print, with the "est. price" label when the value is a guess. */
  label: string;
  basis: string;
};

function round10(value: number): number {
  return Math.round(value / 10) * 10;
}

export function priceView(fragrance: Fragrance): PriceView {
  if (typeof fragrance.priceSar === "number" && fragrance.priceSar > 0) {
    const price = Math.round(fragrance.priceSar);
    return {
      priceSar: price,
      minSar: price,
      maxSar: price,
      estimated: false,
      label: `SAR ${price.toLocaleString("en-US")}`,
      basis: "A real price from the catalogue source.",
    };
  }

  const band =
    HOUSE_BANDS[(fragrance.houseType ?? "").toLowerCase()] ?? FALLBACK_BAND;
  const factor = CONCENTRATION_FACTOR[fragrance.concentration] ?? 1;
  const minSar = round10(band[0] * factor);
  const maxSar = round10(band[1] * factor);

  return {
    priceSar: null,
    minSar,
    maxSar,
    estimated: true,
    label: `SAR ${minSar.toLocaleString("en-US")}–${maxSar.toLocaleString("en-US")} · est. price`,
    basis:
      "Estimated from the house type and concentration. It is not a shop price, an offer or a valuation.",
  };
}
