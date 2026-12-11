import type { SupabaseClient } from "@supabase/supabase-js";
import type { JournalEntry, Ownership, Preferences, Review, WishlistItem } from "../types";

/**
 * Mapping between the local store shapes and the Supabase tables. Signed-in
 * mode uses these; local mode never calls this file.
 */

export type MigrationChoice = "never" | "once" | "always";

export type RemoteSnapshot = {
  profileName: string;
  city: string;
  budget: number | null;
  currency: string;
  prefs: Pick<
    Preferences,
    "notes" | "accords" | "families" | "dislikedNotes" | "dislikedAccords" | "dislikedFamilies" | "excludedBrands" | "concentration"
  >;
  collection: Ownership[];
  wishlist: WishlistItem[];
  journal: JournalEntry[];
  reviews: Review[];
  empty: boolean;
};

type Row = Record<string, unknown>;

const STATUS_TO_DB: Record<Ownership["status"], string> = {
  "In rotation": "owned",
  Finished: "finished",
  Sold: "sold",
  Gifted: "gifted",
};

function statusFromDb(value: unknown): Ownership["status"] {
  if (value === "finished") return "Finished";
  if (value === "sold") return "Sold";
  if (value === "gifted") return "Gifted";
  return "In rotation";
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function collectionFromRow(row: Row): Ownership {
  return {
    id: str(row.id),
    fragranceId: str(row.fragrance_id),
    bottleSize: num(row.bottle_size_ml),
    quantity: num(row.quantity) ?? 1,
    remaining: num(row.remaining_pct),
    purchaseDate: str(row.purchase_date) || null,
    price: num(row.purchase_price_sar),
    currency: "SAR",
    retailer: str(row.retailer),
    batchCode: str(row.batch_code),
    status: statusFromDb(row.status),
    rating: num(row.personal_rating),
    notes: str(row.notes),
    shelf: null,
    createdAt: str(row.created_at) || new Date().toISOString(),
  };
}

function wishlistFromRow(row: Row): WishlistItem {
  return {
    id: str(row.id),
    fragranceId: str(row.fragrance_id),
    priority: row.priority === "High" || row.priority === "Low" ? row.priority : "Medium",
    targetPrice: null,
    currency: "SAR",
    notes: str(row.note),
    createdAt: str(row.created_at) || new Date().toISOString(),
  };
}

function journalFromRow(row: Row): JournalEntry {
  return {
    id: str(row.id),
    date: str(row.worn_on) || str(row.created_at).slice(0, 10),
    occasion: str(row.occasion),
    weather: str(row.weather),
    notes: str(row.text),
    items: str(row.fragrance_id)
      ? [{ fragranceId: str(row.fragrance_id), sprays: null, performance: "" }]
      : [],
    createdAt: str(row.created_at) || new Date().toISOString(),
  };
}

function collectionRow(item: Ownership, userId: string) {
  return {
    user_id: userId,
    fragrance_id: item.fragranceId,
    bottle_size_ml: item.bottleSize,
    quantity: item.quantity ?? 1,
    purchase_date: item.purchaseDate || null,
    purchase_price_sar: item.price,
    retailer: item.retailer || null,
    batch_code: item.batchCode || null,
    remaining_pct: item.remaining,
    personal_rating: item.rating,
    notes: item.notes || null,
    status: STATUS_TO_DB[item.status] ?? "owned",
  };
}

function collectionPatch(patch: Partial<Ownership>) {
  const row: Record<string, unknown> = {};
  if (patch.fragranceId !== undefined) row.fragrance_id = patch.fragranceId;
  if (patch.bottleSize !== undefined) row.bottle_size_ml = patch.bottleSize;
  if (patch.quantity !== undefined) row.quantity = patch.quantity;
  if (patch.purchaseDate !== undefined) row.purchase_date = patch.purchaseDate || null;
  if (patch.price !== undefined) row.purchase_price_sar = patch.price;
  if (patch.retailer !== undefined) row.retailer = patch.retailer;
  if (patch.batchCode !== undefined) row.batch_code = patch.batchCode;
  if (patch.remaining !== undefined) row.remaining_pct = patch.remaining;
  if (patch.rating !== undefined) row.personal_rating = patch.rating;
  if (patch.notes !== undefined) row.notes = patch.notes;
  if (patch.status !== undefined) row.status = STATUS_TO_DB[patch.status];
  return row;
}

function wishlistRow(item: WishlistItem, userId: string) {
  return {
    user_id: userId,
    fragrance_id: item.fragranceId,
    note: item.notes || null,
    priority: item.priority,
  };
}

function wishlistPatch(patch: Partial<WishlistItem>) {
  const row: Record<string, unknown> = {};
  if (patch.fragranceId !== undefined) row.fragrance_id = patch.fragranceId;
  if (patch.notes !== undefined) row.note = patch.notes;
  if (patch.priority !== undefined) row.priority = patch.priority;
  return row;
}

function reviewFromRow(row: Row): Review {
  return {
    id: str(row.id),
    userId: str(row.user_id),
    fragranceId: str(row.fragrance_id),
    rating: num(row.rating) ?? 0,
    longevity: num(row.longevity),
    projection: num(row.projection),
    sillage: num(row.sillage),
    wouldBuyAgain:
      row.would_buy_again === true ? true : row.would_buy_again === false ? false : null,
    occasion: str(row.occasion),
    text: str(row.review),
    createdAt: str(row.created_at) || new Date().toISOString(),
    updatedAt: str(row.updated_at) || str(row.created_at) || new Date().toISOString(),
  };
}

function reviewRow(review: Review, userId: string) {
  return {
    user_id: userId,
    fragrance_id: review.fragranceId,
    rating: Math.min(5, Math.max(1, Math.round(review.rating))),
    longevity: review.longevity,
    projection: review.projection,
    sillage: review.sillage,
    would_buy_again: review.wouldBuyAgain,
    occasion: review.occasion || null,
    review: review.text || null,
  };
}

function journalRow(entry: JournalEntry, userId: string) {
  return {
    user_id: userId,
    fragrance_id: entry.items[0]?.fragranceId ?? null,
    worn_on: entry.date || new Date().toISOString().slice(0, 10),
    occasion: entry.occasion || null,
    weather: entry.weather || null,
    text: entry.notes || null,
  };
}

export async function loadRemote(
  supabase: SupabaseClient,
  userId: string,
): Promise<RemoteSnapshot> {
  const [profile, preferences, collection, wishlist, journal, reviews] = await Promise.all([
    supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("preferences").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("collection_items").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("wishlist_items").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("journal_entries").select("*").eq("user_id", userId).order("worn_on", { ascending: false }),
    // Reviews are public to read: the RLS select policy allows every row.
    supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(1000),
  ]);

  const profileRow = (profile.data ?? {}) as Row;
  const prefRow = (preferences.data ?? {}) as Row;
  const collectionRows = (collection.data ?? []) as Row[];
  const wishlistRows = (wishlist.data ?? []) as Row[];
  const journalRows = (journal.data ?? []) as Row[];
  const reviewRows = (reviews.data ?? []) as Row[];

  return {
    profileName: str(profileRow.display_name),
    city: str(profileRow.city),
    budget: num(profileRow.budget_max_sar),
    currency: str(profileRow.currency) || "SAR",
    prefs: {
      notes: stringArray(prefRow.favoured_notes),
      accords: stringArray(prefRow.favoured_accords),
      families: stringArray(prefRow.favoured_families),
      dislikedNotes: stringArray(prefRow.disliked_notes),
      dislikedAccords: stringArray(prefRow.disliked_accords),
      dislikedFamilies: stringArray(prefRow.disliked_families),
      excludedBrands: stringArray(prefRow.excluded_brands),
      concentration: str(prefRow.concentration) || null,
    },
    collection: collectionRows.map(collectionFromRow),
    wishlist: wishlistRows.map(wishlistFromRow),
    journal: journalRows.map(journalFromRow),
    reviews: reviewRows.map(reviewFromRow),
    empty:
      collectionRows.length === 0 &&
      wishlistRows.length === 0 &&
      journalRows.length === 0 &&
      !profile.data &&
      !preferences.data,
  };
}

/** Copy local rows into the account. Never deletes or overwrites a remote row. */
export async function moveLocalData(
  supabase: SupabaseClient,
  userId: string,
  local: {
    collection: Ownership[];
    wishlist: WishlistItem[];
    journal: JournalEntry[];
    reviews: Review[];
  },
  remote: { collection: Ownership[]; wishlist: WishlistItem[] },
): Promise<void> {
  const ownedScents = new Set(remote.collection.map((item) => item.fragranceId));
  const wishedScents = new Set(remote.wishlist.map((item) => item.fragranceId));

  for (const item of local.collection) {
    if (ownedScents.has(item.fragranceId)) continue;
    await supabase.from("collection_items").insert(collectionRow(item, userId));
  }
  for (const item of local.wishlist) {
    if (wishedScents.has(item.fragranceId)) continue;
    await supabase.from("wishlist_items").insert(wishlistRow(item, userId));
  }
  for (const entry of local.journal) {
    await supabase.from("journal_entries").insert(journalRow(entry, userId));
  }
  for (const review of local.reviews) {
    // One review per user and fragrance; an account row always wins.
    await supabase.from("reviews").upsert(reviewRow(review, userId), {
      onConflict: "user_id,fragrance_id",
      ignoreDuplicates: true,
    });
  }
}

export async function saveProfile(
  supabase: SupabaseClient,
  userId: string,
  profile: { name: string; city: string; budget: number | null; currency: string },
): Promise<void> {
  await supabase.from("profiles").upsert(
    {
      user_id: userId,
      display_name: profile.name || null,
      city: profile.city || null,
      budget_max_sar: profile.budget,
      currency: profile.currency || "SAR",
    },
    { onConflict: "user_id" },
  );
}

export async function savePreferences(
  supabase: SupabaseClient,
  userId: string,
  prefs: Preferences,
): Promise<void> {
  await supabase.from("preferences").upsert(
    {
      user_id: userId,
      favoured_notes: prefs.notes,
      disliked_notes: prefs.dislikedNotes,
      favoured_accords: prefs.accords,
      disliked_accords: prefs.dislikedAccords,
      favoured_families: prefs.families,
      disliked_families: prefs.dislikedFamilies,
      favoured_brands: [],
      excluded_brands: prefs.excludedBrands,
      concentration: prefs.concentration,
      occasions: [],
      seasons: [],
    },
    { onConflict: "user_id" },
  );
}

export async function insertCollection(
  supabase: SupabaseClient,
  userId: string,
  item: Ownership,
): Promise<string | null> {
  const { data } = await supabase
    .from("collection_items")
    .insert(collectionRow(item, userId))
    .select("id")
    .single();
  return data?.id ? String(data.id) : null;
}

export async function updateCollection(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<Ownership>,
): Promise<void> {
  await supabase.from("collection_items").update(collectionPatch(patch)).eq("id", id);
}

export async function deleteCollection(supabase: SupabaseClient, id: string): Promise<void> {
  await supabase.from("collection_items").delete().eq("id", id);
}

export async function insertWishlist(
  supabase: SupabaseClient,
  userId: string,
  item: WishlistItem,
): Promise<string | null> {
  const { data } = await supabase
    .from("wishlist_items")
    .insert(wishlistRow(item, userId))
    .select("id")
    .single();
  return data?.id ? String(data.id) : null;
}

export async function updateWishlist(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<WishlistItem>,
): Promise<void> {
  await supabase.from("wishlist_items").update(wishlistPatch(patch)).eq("id", id);
}

export async function deleteWishlist(supabase: SupabaseClient, id: string): Promise<void> {
  await supabase.from("wishlist_items").delete().eq("id", id);
}

export async function insertJournal(
  supabase: SupabaseClient,
  userId: string,
  entry: JournalEntry,
): Promise<string | null> {
  const { data } = await supabase
    .from("journal_entries")
    .insert(journalRow(entry, userId))
    .select("id")
    .single();
  return data?.id ? String(data.id) : null;
}

export async function deleteJournal(supabase: SupabaseClient, id: string): Promise<void> {
  await supabase.from("journal_entries").delete().eq("id", id);
}

/** Insert or update the signed-in user's one review for a fragrance. */
export async function saveReview(
  supabase: SupabaseClient,
  userId: string,
  review: Review,
): Promise<Review | null> {
  const { data } = await supabase
    .from("reviews")
    .upsert(reviewRow(review, userId), { onConflict: "user_id,fragrance_id" })
    .select("*")
    .single();
  return data ? reviewFromRow(data as Row) : null;
}

export async function deleteReview(supabase: SupabaseClient, id: string): Promise<void> {
  await supabase.from("reviews").delete().eq("id", id);
}

/** Mirror the review rating into the profile ratings table. One row per user. */
export async function saveFragranceRating(
  supabase: SupabaseClient,
  userId: string,
  fragranceId: string,
  rating: number,
): Promise<void> {
  await supabase.from("fragrance_ratings").upsert(
    {
      user_id: userId,
      fragrance_id: fragranceId,
      rating: Math.min(5, Math.max(1, Math.round(rating))),
    },
    { onConflict: "user_id,fragrance_id" },
  );
}

export async function deleteFragranceRating(
  supabase: SupabaseClient,
  userId: string,
  fragranceId: string,
): Promise<void> {
  await supabase
    .from("fragrance_ratings")
    .delete()
    .eq("user_id", userId)
    .eq("fragrance_id", fragranceId);
}
