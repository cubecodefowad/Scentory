import type { MetadataRoute } from "next";
import { CATALOGUE } from "@/lib/catalogue";
import { SITE_URL } from "@/lib/site";

/**
 * Public pages plus every fragrance detail page. The catalogue is capped at
 * 5,000 entries; split the sitemap if it grows past that.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/discover", "/consultant", "/terms", "/privacy"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));

  const fragrances = CATALOGUE.slice(0, 5_000).map((fragrance) => ({
    url: `${SITE_URL}/fragrance/${fragrance.id}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...pages, ...fragrances];
}
