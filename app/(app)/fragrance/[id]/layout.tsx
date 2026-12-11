import type { Metadata } from "next";
import { getFragrance, notesOf } from "@/lib/catalogue";
import { supabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const fragrance = getFragrance(id);
  if (!fragrance) {
    return {
      title: "Fragrance not found",
      description: "This fragrance is not in the Scentory catalogue.",
      robots: { index: false, follow: true },
    };
  }

  const title = `${fragrance.name} by ${fragrance.brand} — notes, seasons, reviews`;
  const notes = notesOf(fragrance).slice(0, 6).join(", ").toLowerCase();
  const family = fragrance.family.toLowerCase();
  const article = /^[aeiou]/.test(family) ? "an" : "a";
  const description = `${fragrance.name} by ${fragrance.brand} is ${article} ${family} ${fragrance.concentration.toLowerCase()} fragrance from ${fragrance.year}. Notes: ${notes}. Seasons, occasions and real user reviews.`;

  return {
    title,
    description,
    alternates: { canonical: `/fragrance/${fragrance.id}` },
    openGraph: {
      type: "article",
      locale: "en_US",
      url: `/fragrance/${fragrance.id}`,
      siteName: SITE_NAME,
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Real review average, or null. Never a catalogue number. */
async function reviewRating(fragranceId: string) {
  if (!supabaseConfigured) return null;
  const supabase = await getServerSupabase();
  if (!supabase) return null;
  const { data } = await supabase
    .from("reviews")
    .select("rating")
    .eq("fragrance_id", fragranceId)
    .limit(1000);
  if (!data || data.length === 0) return null;
  const ratings = data
    .map((row) => Number(row.rating))
    .filter((value) => Number.isFinite(value) && value >= 1 && value <= 5);
  if (ratings.length === 0) return null;
  const average = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
  return { count: ratings.length, average: Math.round(average * 10) / 10 };
}

export default async function FragranceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const fragrance = getFragrance(id);
  if (!fragrance) return children;

  const rating = await reviewRating(fragrance.id);
  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${fragrance.name} by ${fragrance.brand}`,
    brand: { "@type": "Brand", name: fragrance.brand },
    description:
      fragrance.description ||
      `${fragrance.family} fragrance from ${fragrance.brand}, released in ${fragrance.year}.`,
    category: fragrance.family,
    url: `${SITE_URL}/fragrance/${fragrance.id}`,
    ...(rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.average,
            reviewCount: rating.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return (
    <>
      {children}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(product).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
