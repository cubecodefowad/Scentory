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
| `GEMINI_API_KEY` | Server-side only. Enables the Gemini consultant in `app/api/consult/route.ts`. |
| `GEMINI_CONSULT_MODEL` | Default `gemini-3.5-flash-lite`. Model for the two consultant steps. |
| `GEMINI_FAST_MODEL` | Default `gemini-3.5-flash-lite`. Used by `/api/narrate` and as a fallback model id. |
| `GEMINI_PRIMARY_MODEL` | Reserved for heavier reasoning. `gemini-2.5-pro` is closed to new keys. |
| `GEMINI_EMBEDDING_MODEL` | Reserved for the future pgvector layer. |

Older IDs such as `gemini-2.5-flash` return 404 for new keys. The default is
`gemini-3.5-flash-lite`; override it without a code change if Google retires that model too. No OpenAI
integration exists. Keys never reach the browser.

One consult message makes two Gemini requests: one to classify the request, one to rank the
shortlist. A 429 or 503 is retried once after the wait Google sends. A free-tier key has small
daily quotas (20 requests per day for `gemini-3.5-flash`), so steady use needs billing on the
Google project or a larger quota. When Gemini cannot answer, the route uses the local engine and
the page says `Local match`.

## Accounts and sync (optional)

Without the two Supabase values the app runs in local mode: every page works and all
personal records stay in `localStorage`. Accounts switch on as soon as both values exist.

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the whole of `supabase/schema.sql`, and run it. This creates the
   tables, indexes, triggers and row level security policies.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. Add them to `.env.local`:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

5. Restart the app. The two `NEXT_PUBLIC_*` values are baked in at build time, so after you
   change them run `next build` and then restart; a restart alone keeps the old values.

Magic links need the site URL in **Authentication → URL Configuration**. For fast local
testing, turn off **Confirm email** in **Authentication → Providers → Email**; otherwise each
new account must confirm its email before the first sign-in.

The signed-in account page shows the email and the number of synced bottles, wishlist rows,
journal entries and ratings. On the first sign-in with local data, one dialog asks whether to
move that data to the account. It never overwrites an account row.

## How the consultant works

1. The browser sends the message and the last six turns to `POST /api/consult`.
2. **Classification (Gemini).** Gemini turns the message and the recent turns into strict JSON:
   notes, exclusions, accords, families, seasons, occasions, gender, concentration, a SAR
   budget, region (Arab or Gulf house), houses and free-text wishes. If the message names
   nothing rankable, it returns one short follow-up question.
3. **Hard filters (code).** The server applies every exclusion itself: disliked or excluded
   notes and accords, brand, season tags, region, gender, concentration, a budget ceiling and
   the dominant-sweet rule. Gemini never sees a scent that breaks a rule.
4. **Shortlist.** At most 40 records are scored with the local weights (notes 25%, accords 20%,
   profile 20%, family 15%, season/occasion 10%) and sent to Gemini with name, house, family,
   seasons, occasions, accords and key notes.
5. **Selection (Gemini).** Gemini returns 3 to 5 ids with one reason and one drawback each. The
   server drops every id that is not in the shortlist, so it cannot invent a perfume. A bad or
   empty answer is retried once; after that the local engine answers.
6. **Fallback.** With no key, a timeout (20 s per call), a bad answer or a network error, the
   deterministic engine from earlier pieces answers. The page labels the answer **Local match**;
   a Gemini answer is labelled **Chosen by Gemini**.

Budget is parsed but not applied as a filter: the catalogue has no verified prices. The app says
so instead of guessing.

## Routes

`/` dashboard · `/consultant` chat · `/discover` catalogue · `/fragrance/[id]` detail ·
`/collection` bottles · `/wishlist` · `/journal` calendar and timeline · `/compare` ·
`/layering` · `/purchase` advisor · `/insights` gaps, overlap, spend · `/profile` preferences,
data, method · `/onboarding` three-step setup.

API: `GET /api/weather?city=Riyadh`, `POST /api/consult`, `POST /api/narrate`.

## Reviews and ratings

- Reviews are written in the app: one per user per fragrance, editable and deletable by its
  author. In local mode they stay in `localStorage` and the block says **On this device**.
  Signed in, they go to the `reviews` table. Everyone may read a review; only the author may
  write it.
- The average, count and distribution bar use only those real rows. With no reviews the page
  says **No ratings yet** and shows no number. The catalogue has no rating fields.
- **What people say** calls `POST /api/review-insight`. Fewer than three reviews returns
  **Not enough reviews yet**. Without `GEMINI_API_KEY`, on a timeout, or on a bad answer, a
  rule-based summary over the real numbers and words is shown and tagged **Local summary**.
  Gemini answers are tagged **Chosen by Gemini**. A theme whose quote does not appear in a
  real review is dropped.
- Signed-in ratings also go to `fragrance_ratings`, one row per user per fragrance, so the
  account page can count them.
- External reviews are a seam only. `getExternalReviews` in `lib/external-reviews.ts` returns
  an empty array today. Fragrantica's known terms are non-commercial only, so nothing is
  downloaded or bundled. The UI and the analysis work with zero external reviews.

## Limits and safety

- `lib/rate-limit.ts` holds one in-memory token bucket per key and the limit values: about
  20 AI requests per 10 minutes per IP, 60 per hour per signed-in user, and 30 review writes
  per minute per IP. A blocked call returns 429 with a `Retry-After` header; the consultant
  and the review summary show a plain message and fall back to local mode.
- In-memory buckets reset when the server restarts, and each process keeps its own. In
  production behind several instances, use Upstash Redis (or another shared store) with the
  same limits.
- `/terms` and `/privacy` are honest starting drafts. Cube must review them, and a lawyer
  should check them, before launch. Both carry a draft note and a last-updated date.

## Design notes

See `DESIGN.md`: near-white and near-black neutrals, one accent, a system sans, flat cards with
hairline borders, and the accord ribbon as the only colour data. Light and dark themes, keyboard
focus states, reduced-motion support, mobile tab bar.

## Known limits

- No auth, backend, database or RLS. Every record is on the device.
- No licensed FragDB data, review analysis, ratings or product photography.
- Prices are estimates, clearly labelled, not shop prices. 10ML supplies no price field.
- Weather is fetched without a saved location permission; the city is the only input.
- Gemini selection is unexercised in this environment because no key was configured. The
  fallback path is tested; a keyed run needs `GEMINI_API_KEY`.
