import type { ExternalReview } from "./types";

/**
 * Seam for a licensed external review dataset. It currently returns no rows.
 *
 * A Fragrantica review dump would be loaded here, for example from
 * `data/external-reviews/fragrantica.json` (never committed while unlicensed),
 * and filtered by `fragranceId`. The known Fragrantica terms are
 * non-commercial only, and cube has not agreed to them, so nothing is
 * downloaded or bundled. The UI and the analysis already work with zero rows.
 *
 * Rules for any future dataset:
 * - Check the licence allows this use before importing. Non-commercial only
 *   means no paid product, ads or resale around it.
 * - Keep attribution and source URLs next to each row.
 * - Do not merge external ratings into the app's own average. Show them apart.
 */
export async function getExternalReviews(_fragranceId: string): Promise<ExternalReview[]> {
  return [];
}
