#!/usr/bin/env node
/**
 * Import the Scentory catalogue from the 10ML Fragrance Index API.
 *
 *   node scripts/import-catalogue.mjs            # cached run, 2,400 perfumes
 *   node scripts/import-catalogue.mjs --refresh  # ignore the local cache
 *   node scripts/import-catalogue.mjs --target=2000
 *
 * Data: 10ML Fragrance Index (https://10ml.com/perfume-api). Free, no key.
 * The licence allows commercial use and caching, with a visible credit.
 * Raw responses are cached in .cache/10ml so a second run is repeatable and
 * does not depend on the network. Nothing here runs in the browser.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const API = "https://mcp.10ml.com/api/v1";
const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE_DIR = path.join(ROOT, ".cache", "10ml");
const OUT = path.join(ROOT, "data", "catalogue.json");
const TARGET = Number(
  process.argv.find((arg) => arg.startsWith("--target="))?.split("=")[1] ?? 2400,
);
const REFRESH = process.argv.includes("--refresh");
const TODAY = new Date().toISOString().slice(0, 10);

/** Houses that make the Gulf and wider Arab market legible. */
const ARAB_COUNTRIES = new Set([
  "United Arab Emirates",
  "Saudi Arabia",
  "Kuwait",
  "Qatar",
  "Bahrain",
  "Oman",
  "Egypt",
  "Jordan",
  "Lebanon",
  "Iraq",
  "Morocco",
  "Tunisia",
  "Algeria",
  "Syria",
  "Yemen",
  "Libya",
  "Sudan",
  "Palestine",
]);

/** Well-known houses used to round the catalogue out beyond the Gulf. */
const ICONIC = [
  "Dior",
  "Guerlain",
  "Tom Ford",
  "Creed",
  "Xerjoff",
  "Amouage",
  "Montale",
  "Mancera",
  "Le Labo",
  "Byredo",
  "Diptyque",
  "Hermès",
  "Acqua di Parma",
  "Yves Saint Laurent",
  "Nishane",
  "Serge Lutens",
  "Jo Malone London",
  "Maison Margiela",
  "Parfums de Marly",
  "Bond No. 9",
  "Tiziana Terenzi",
  "Frederic Malle",
  "By Kilian",
  "Kilian",
];

/**
 * The API lists accords from strongest to weakest, with no numeric value.
 * These presentation weights follow that order. They are not measurements,
 * and the catalogue meta says so.
 */
const ACCORD_WEIGHTS = [96, 88, 78, 68, 58, 48, 38, 30];

const CONCENTRATIONS = [
  [/extrait|parfum extrait/i, "Extrait de Parfum"],
  [/eau de parfum|^edp$/i, "Eau de Parfum"],
  [/eau de toilette|^edt$/i, "Eau de Toilette"],
  [/eau de cologne|^edc$|cologne/i, "Eau de Cologne"],
  [/attar|oil/i, "Attar Oil"],
  [/^parfum$/i, "Parfum"],
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const cacheKey = (url) => createHash("sha1").update(url).digest("hex");

async function fetchJson(url, { retries = 4 } = {}) {
  const file = path.join(CACHE_DIR, `${cacheKey(url)}.json`);
  if (!REFRESH) {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch {
      /* not cached yet */
    }
  }

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { accept: "application/json", "user-agent": "Scentory catalogue import" },
        signal: AbortSignal.timeout(30_000),
      });
      if (response.status === 404) return null;
      if (!response.ok) {
        const body = (await response.text()).slice(0, 160);
        throw new Error(`HTTP ${response.status} ${url} ${body}`);
      }
      const json = await response.json();
      await mkdir(CACHE_DIR, { recursive: true });
      await writeFile(file, JSON.stringify(json));
      return json;
    } catch (error) {
      if (attempt === retries) throw error;
      await sleep(600 * 2 ** attempt);
    }
  }
  return null;
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

function titleCase(value) {
  return String(value ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word.length <= 2 && word !== "oud" && word !== "edp"
        ? word.toLowerCase()
        : word[0].toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(" ");
}

function mapGender(value) {
  const text = String(value ?? "").toLowerCase();
  if (text.startsWith("men")) return "Men";
  if (text.startsWith("women")) return "Women";
  return "Unisex";
}

function mapConcentration(value) {
  const text = String(value ?? "").trim();
  if (!text) return "Eau de Parfum";
  for (const [pattern, label] of CONCENTRATIONS) {
    if (pattern.test(text)) return label;
  }
  return "Eau de Parfum";
}

function uniqueNotes(value) {
  const notes = (Array.isArray(value) ? value : [])
    .map((note) => String(note ?? "").trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(notes)];
}

function buildNotes(perfume) {
  const pyramid = perfume.pyramid ?? {};
  const top = uniqueNotes(pyramid.top);
  const heart = uniqueNotes(pyramid.heart);
  const base = uniqueNotes(pyramid.base);
  if (top.length + heart.length + base.length > 0) return { top, heart, base };
  // No pyramid: keep the key notes, but do not assign invented layers.
  const keyNotes = uniqueNotes(perfume.key_notes);
  return { top: [], heart: keyNotes, base: [] };
}

function buildAccords(perfume) {
  const names = (Array.isArray(perfume.accords) ? perfume.accords : [])
    .map((name) => titleCase(name))
    .filter(Boolean);
  return [...new Set(names)]
    .slice(0, ACCORD_WEIGHTS.length)
    .map((name, index) => ({ name, weight: ACCORD_WEIGHTS[index] }));
}

async function loadHouses() {
  const houses = [];
  let cursor = null;
  do {
    const url = `${API}/houses?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const page = await fetchJson(url);
    houses.push(...(page?.houses ?? []));
    cursor = page?.next_cursor ?? null;
  } while (cursor);
  return houses;
}

/** Every perfume id for one house, following the cursor. */
async function listHouse(houseId) {
  const ids = [];
  let cursor = null;
  let pages = 0;
  do {
    const url = `${API}/perfumes?house=${encodeURIComponent(houseId)}&limit=20${
      cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""
    }`;
    const page = await fetchJson(url);
    for (const item of page?.results ?? []) ids.push(item.id);
    cursor = page?.next_cursor ?? null;
    pages += 1;
  } while (cursor && pages < 40);
  return [...new Set(ids)];
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });

  console.log("Fetching houses…");
  const houses = await loadHouses();
  const byId = new Map(houses.map((house) => [house.id, house]));

  const arab = houses
    .filter(
      (house) => house.type === "middle-eastern" || ARAB_COUNTRIES.has(house.country),
    )
    .sort((a, b) => b.perfumes_in_index - a.perfumes_in_index || a.name.localeCompare(b.name));

  const iconic = ICONIC.map((name) =>
    houses.find((house) => house.name.toLowerCase() === name.toLowerCase()),
  ).filter(Boolean);

  const housePlan = [...arab];
  const planned = new Set(housePlan.map((house) => house.id));
  for (const house of iconic) {
    if (!planned.has(house.id)) {
      housePlan.push(house);
      planned.add(house.id);
    }
  }

  console.log(
    `${houses.length} houses in the index; ${arab.length} Arab or Gulf houses (${arab.reduce(
      (sum, house) => sum + house.perfumes_in_index,
      0,
    )} perfumes).`,
  );

  const ids = [];
  const seen = new Set();
  for (const house of housePlan) {
    const houseIds = await listHouse(house.id);
    for (const id of houseIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
    console.log(`  ${house.name}: ${houseIds.length} listed (${ids.length} total)`);
    await sleep(40);
    if (ids.length >= TARGET && housePlan.indexOf(house) >= arab.length - 1) break;
  }

  const selected = ids.slice(0, TARGET);
  console.log(`Fetching ${selected.length} perfume records…`);

  let done = 0;
  let missing = 0;
  const records = await mapLimit(selected, 6, async (id) => {
    let detail = null;
    try {
      detail = await fetchJson(
        `${API}/perfumes/${encodeURIComponent(id)}?format=detailed`,
      );
    } catch (error) {
      console.warn(`  skipped ${id}: ${error.message}`);
    }
    done += 1;
    if (done % 200 === 0) console.log(`  ${done}/${selected.length}`);
    await sleep(50);
    const perfume = detail?.perfume;
    if (!perfume) {
      missing += 1;
      return null;
    }

    const house = byId.get(perfume.id?.split("-")[0]) ?? null;
    const houseInfo = detail.house_info ?? {};
    const brand =
      perfume.house ?? houseInfo.name ?? house?.name ?? "Unknown house";
    const family = perfume.family ? titleCase(perfume.family) : "Unclassified";
    const notes = buildNotes(perfume);
    const accords = buildAccords(perfume);
    const description =
      perfume.character?.trim() ||
      `A ${family.toLowerCase()} fragrance from ${brand}.`;

    return {
      id: perfume.id,
      name: perfume.name,
      brand,
      concentration: mapConcentration(perfume.concentration),
      year: Number(perfume.year) || 0,
      perfumer:
        Array.isArray(perfume.perfumers) && perfume.perfumers.length > 0
          ? perfume.perfumers.join(", ")
          : null,
      family,
      gender: mapGender(perfume.gender),
      description,
      notes,
      accords,
      seasons: Array.isArray(perfume.seasons) ? perfume.seasons : [],
      occasions: Array.isArray(perfume.occasions) ? perfume.occasions : [],
      styles: Array.isArray(perfume.styles) ? perfume.styles : [],
      houseCountry: houseInfo.country ?? house?.country ?? null,
      houseType: houseInfo.type ?? house?.type ?? null,
      priceSar: null,
    };
  });

  const fragrances = records.filter(Boolean);
  if (fragrances.length < 2000) {
    throw new Error(
      `Only ${fragrances.length} records were imported; the brief needs at least 2,000.`,
    );
  }

  const arabCount = fragrances.filter(
    (f) => f.houseType === "middle-eastern" || ARAB_COUNTRIES.has(f.houseCountry),
  ).length;

  const catalogue = {
    meta: {
      name: "10ML Fragrance Index catalogue",
      sourceVersion: `10ml-${TODAY}`,
      source: `${API}/perfumes`,
      sourceUrl: "https://10ml.com/perfume-api",
      credit: "Data: 10ML Fragrance Index",
      licence:
        "Free to use and cache, including commercially, with a visible credit to the 10ML Fragrance Index. No API key is required.",
      importedAt: new Date().toISOString(),
      count: fragrances.length,
      arabCount,
      note: "Imported from the 10ML Fragrance Index. Notes, accords, family, seasons, occasions, house country and house type come from the API. There are no ratings, reviews, shop prices or product images. Accord bar weights follow the order of the API accord list; they are not measured intensity.",
    },
    fragrances,
  };

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(catalogue, null, 2) + "\n");
  console.log(
    `Wrote ${fragrances.length} fragrances (${arabCount} from Arab or Gulf houses) to ${OUT}` +
      (missing ? `; ${missing} detail records were unavailable.` : "."),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
