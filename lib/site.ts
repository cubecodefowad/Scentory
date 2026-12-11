/** One place for the public site address and name, used by metadata and sitemap. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
export const SITE_NAME = "Scentory";
export const SITE_DESCRIPTION =
  "Browse a fragrance catalogue, read real user reviews, and ask for recommendations that respect your taste.";
