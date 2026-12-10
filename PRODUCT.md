# Scentory — Product context

Scentory is a personal fragrance intelligence app: a curated catalogue, a consultant that explains
what a fragrance smells like, and a private record of what you own and wear.

## Users

Fragrance collectors and enthusiasts who buy carefully. They want to avoid blind buys they will
dislike, understand why a fragrance smells the way it does, and see their own collection clearly.
Many are in the Gulf region; budgets are often quoted in SAR.

## Modes

The product is an **Operate** surface. People come to answer one question quickly: "should I wear,
buy, or try this?" Scanability, honest data and speed outrank expression. Brand lives in restraint:
neutral surfaces, hairline rules, one accent colour, a system sans, tabular numerals for data.

## Product truths

1. Catalogue facts come from the catalogue. Scentory never invents a fragrance, a note or a price.
2. Community opinion is opinion, labelled with how many reviews it is based on.
3. Every recommendation can be explained from matched notes, accords and the user's own profile.
4. Hard exclusions (notes, families, brands, owned bottles) are never overridden.
5. The app must remain fully useful with no AI provider connected.
6. User data stays on the device until a backend is connected. Personalisation is opt-in.

## Current build

Web application only. Local-first state (browser storage). Catalogue is a labelled demo dataset
shaped like the FragDB schema, standing in until the licensed dataset is ingested. Gemini narration
activates only when a server-side key exists; the ranking engine is deterministic TypeScript.
