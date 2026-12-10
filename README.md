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
| Catalogue browse, search, filters, detail | Implemented, demo dataset |
| Consultant with hard filters + weighted ranking | Implemented in TypeScript |
| Optional Gemini narration | Implemented, inactive without a key |
| Profile, collection, wishlist, journal | Implemented, local-first |
| Compare, layering, purchase advisor, insights | Implemented, deterministic |
| Weather | Open-Meteo live, cached 15 minutes |
| AI chat history | Stored locally, capped at 20 conversations |
| iOS app (Expo), FastAPI service, Supabase, FragDB ingestion, auth | Not built yet |

The app is a complete, working web surface. It is not a full monorepo with a Python service, and
it has no account system: all personal records live in `localStorage` under one key.

## Data honesty

- `data/catalogue.json` is a **labelled demo catalogue** of 26 fragrances. Notes, accords, families,
  houses, perfumers and years reflect published product information.
- It contains **no ratings, reviews, prices, stock or licensed images**. Scentory does not invent
  them. Review intelligence therefore shows an explicit no-evidence state, and the review weight
  in ranking is dormant and renormalised.
- Bottle illustrations are drawn from each fragrance's own accord weights — no fake photography.
- FragDB is not connected. The ingestion boundary is `lib/catalogue.ts`: swap the JSON source for a
  database query and preserve `sourceVersion`, internal IDs and `fragdb_id` when it arrives.
- Weather comes from Open-Meteo (no API key) and is presented as guidance, never a prediction.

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
   concentration, cut, dominant-sweet exclusion.
3. `scoreFragrance` ranks with configurable weights: notes 25%, accords 20%, profile 20%,
   family 15%, season/occasion 10%. Review sentiment (10%) is excluded without data and the
   remaining weights are renormalised.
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
- No licensed FragDB data, review analysis, ratings, prices or product photography.
- Weather is fetched without a saved location permission; the city is the only input.
- Gemini narration is unexercised in this environment because no key was configured.
