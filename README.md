# Scentory

A fragrance intelligence web app: a catalogue you can trust, a consultant that explains its
answers, and a private record of what you own and wear.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build, type-checked
```

Requirements: Node 20+, npm 10+.

## What is in this build

| Area | State |
|---|---|
| Web app (Next.js 15, TypeScript, Tailwind 4) | Implemented |
| Catalogue browse, search, filters, detail | Implemented, 10ML Fragrance Index import |
| Consultant with hard filters + weighted ranking | Implemented in TypeScript |
| Optional Gemini narration | Implemented, inactive without a key |
| Profile, collection, wishlist, journal | Implemented, local-first |
| Compare, layering, purchase advisor, insights | Implemented, deterministic |
| Weather | Open-Meteo live, cached 15 minutes |
| AI chat history | Stored locally, capped at 20 conversations |
| iOS app (Expo), FastAPI service, Supabase, FragDB ingestion, auth | Not built yet |

The app is a complete, working web surface. It is not a full monorepo with a Python service, and
it has no account system: all personal records live in `localStorage` under one key.

## Where the data comes from

`data/catalogue.json` is built from the **10ML Fragrance Index API**
(`https://mcp.10ml.com/api/v1`), a free, keyless, read-only JSON API of 6,000+ perfumes and 249
houses. The import keeps the API's stable perfume id, plus the name, house, concentration, year,
family, gender, description (the API's `character`), note pyramid, accords, season tags, occasion
tags, style words, house country and house type.

The licence allows commercial use and caching, on one condition: a visible credit, **"Data: 10ML
Fragrance Index"**, linked to <https://10ml.com/perfume-api>. The credit appears on Discover and on
every fragrance page. There is no API key and no rate limit; the import keeps a polite pace.

- The current file holds **2,396 perfumes from 34 houses, 2,005 of them from Arab or Gulf houses**
  (Lattafa, Armaf, Al Haramain, Paris Corner, Ard Al Zaafaran, Khadlaj, Zimaya, Swiss Arabian,
  Arabian Oud, Rasasi, Afnan, Ajmal, Amouage and others).
- **No ratings or reviews.** The API has none, so every review panel keeps its explicit no-evidence
  state. The review weight in ranking is dormant and renormalised. A later piece can fill
  `lib/types.ts` with real review data without changing the pages.
- **No shop prices.** No free source gives a verified SAR price, so the catalogue stores
  `priceSar: null` and `lib/pricing.ts` returns an estimated retail range derived from house type
  and concentration. Every estimate is printed with the label **"est. price"** and is never
  presented as a fact.
- **No product images.** Bottle illustrations are still drawn from accord weights — no scraping, no
  fake photography. The API has no image fields.
- Accord bar weights follow the order of the API accord list. They are presentation weights, not
  measured intensity, and the catalogue meta says so.
- House logos, stock and availability are not included. FragDB is not connected.
- Weather comes from Open-Meteo (no API key) and is presented as guidance, never a prediction.

### Re-run the import

```bash
node scripts/import-catalogue.mjs              # 2,400 records, uses the local cache
node scripts/import-catalogue.mjs --refresh    # ignore the cache and fetch again
node scripts/import-catalogue.mjs --target=2000
```

The script needs Node 20+ and no packages. It caches every raw API response in `.cache/10ml/`
(git-ignored), so a second run is repeatable and offline. It never runs in the browser, and the app
only reads the generated `data/catalogue.json`. If a detail record is missing, the script skips it
and still requires at least 2,000 records before it writes the file.

The same import runs in GitHub Actions: **Actions → Import catalogue → Run workflow**
(`.github/workflows/import-catalogue.yml`). The runner commits the refreshed `data/catalogue.json`
to `main`, so nobody has to upload a 2 MB file by hand.

## Environment variables

Copy `.env.example` to `.env.local` if you want Gemini narration.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Server-side only. Enables narration in `app/api/narrate/route.ts`. |
| `GEMINI_FAST_MODEL` | Default `gemini-2.5-flash`. |
| `GEMINI_PRIMARY_MODEL` | Default `gemini-2.5-pro` (reserved for heavier reasoning). |
| `GEMINI_EMBEDDING_MODEL` | Reserved for the future pgvector layer. |

The brief's proposed IDs (`gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-embedding-2`) are not
public Google models; real IDs are used and can be overridden without a code change. No OpenAI
integration exists. Keys never reach the browser.

## How the consultant works

1. `parseRequirements` turns free text into structured requirements (notes, accords, families,
   seasons, occasions, budget, exclusions, similar-to).
2. Hard filters run first: owned bottles, disliked notes/accords/families, excluded houses,
   concentration, cut, dominant-sweet exclusion, house region.
3. `scoreFragrance` ranks with configurable weights: notes 25%, accords 20%, profile 20%,
   family 15%, season/occasion 10%. Review sentiment (10%) is excluded without data and the
   remaining weights are renormalised. Catalogue season tags are read before accord guesses.
4. `explain` builds reasons and drawbacks from matched catalogue fields only.
5. Optionally, Gemini rewrites the two-sentence introduction from the retrieved records. If it
   fails, times out or has no key, local templates stand.

Budget is parsed but not applied as a filter: the catalogue has no verified prices. The app says
so instead of guessing.

## Routes

`/` dashboard · `/consultant` chat · `/discover` catalogue · `/fragrance/[id]` detail ·
`/collection` bottles · `/wishlist` · `/journal` calendar and timeline · `/compare` ·
`/layering` · `/purchase` advisor · `/insights` gaps, overlap, spend · `/profile` preferences,
data, method · `/onboarding` three-step setup.

API: `GET /api/weather?city=Riyadh`, `POST /api/narrate`.

## Design notes

See `DESIGN.md`: near-white and near-black neutrals, one accent, a system sans, flat cards with
hairline borders, and the accord ribbon as the only colour data. Light and dark themes, keyboard
focus states, reduced-motion support, mobile tab bar.

## Known limits

- No auth, backend, database or RLS. Every record is on the device.
- No licensed FragDB data, review analysis, ratings or product photography.
- Prices are estimates, clearly labelled, not shop prices. 10ML supplies no price field.
- Weather is fetched without a saved location permission; the city is the only input.
- Gemini narration is unexercised in this environment because no key was configured.
