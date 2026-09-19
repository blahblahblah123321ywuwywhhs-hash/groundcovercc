# Audience personas — Fomo benchmark vs GroundCover

**Not** Fomo internal data. Public disclosures + **labeled inference** for product and pitch. See sources in `src/lib/audience/personas.ts`.

**Related:** `docs/PITCH.md` · `/demo` (live sim mix)

---

## Personas (shared vocabulary)

| ID | Who | GroundCover UX |
|----|-----|----------------|
| **Watcher** | Clicks link, maybe follows; never trades | Premiere, hoarding story, no wallet shame |
| **Normie (first crypto)** | Apple Pay / fiat; first time onchain | Practice `/demo`, plain copy, small defaults |
| **Normie fan** | Came for the creator; merch-sized stack | **Primary buyer** — fan caps, trust panel |
| **Crypto-casual** | Has wallet elsewhere; tries mobile memes | Guardrails + chart mode unlock |
| **Memecoin-intermediate** | Knows snipers/rugs; part-time trench | Visible tape; not the design center |
| **Memecoin degen / KOL** | Whales, snipers, leaderboard supply | Small % users; loud volume; not the pitch |

---

## Fomo — what is actually disclosed

| Metric | ~Value | Notes |
|--------|--------|--------|
| Registered users | 625k+ | May mean signup, not funded |
| Ever traded | ~29% of users | ~180–200k people |
| First-time crypto buyers | ~68k | Company / press figure |
| DAU (founder quote) | ~50–60k | Definition not public |

**Strict normie proxy:** 68k ÷ 625k ≈ **11%** of all signups are explicitly first-time crypto.

**Among ever-traders (upper bound):** 68k ÷ 200k ≈ **34%** if every first-timer also traded (likely directionally right, not proven).

Fomo does **not** publish normie vs experienced **memecoin** trader percentages.

---

## Inferred mixes (assumptions — use in pitch with disclaimer)

### All signups (Fomo-shaped social trading app)

| Persona | % | Source |
|---------|---|--------|
| Watcher (never traded) | 71 | ~100% − 29% trader ratio |
| Normie (first crypto) | 11 | 68k / 625k |
| Crypto-casual | 8 | inferred remainder |
| Memecoin-intermediate | 7 | inferred |
| Memecoin degen | 3 | inferred |

### Ever-traded cohort only

| Persona | % | Source |
|---------|---|--------|
| Normie (first crypto) | 34 | 68k / ~200k traders |
| Crypto-casual | 28 | inferred |
| Memecoin-intermediate | 28 | inferred |
| Memecoin degen | 10 | inferred |

### Who hits buy on **memecoins** (tape — not perps)

Degens and intermediates **over-index** vs signups. Working model for chart UX:

| Persona | % |
|---------|---|
| Normie (first crypto) | 22 |
| Crypto-casual | 25 |
| Memecoin-intermediate | 38 |
| Memecoin degen | 15 |

Use this when comparing **Fomo chart energy** to **GroundCover official coin page** — we are **not** building a global degen tape first.

---

## GroundCover target (official creator coin page)

| Persona | % | Why |
|---------|---|-----|
| Watcher | 86 | Most fans watch; that’s OK |
| Normie fan | 10 | Merch-sized stacks |
| Crypto-casual | 2.5 | Optional chart mode |
| Memecoin-intermediate | 1.2 | Liquidity / realism |
| Memecoin degen | 0.3 | Not the customer we optimize for |

Revenue model assumes **creator-paid launch + SaaS + Stack Exchange**, not “every fan apes.”

---

## Product wiring

| Surface | What |
|---------|------|
| `/pitch` | Public one-pager — audience comparison + business model (no login) |
| `/demo` | Simulated traders tagged by persona; **Audience** panel (Fomo vs GroundCover vs live tape) |
| `/api/demo` | Returns `audienceMap` JSON (same constants as code) |
| Practice card (home) | Points fans to demo before first stack |
| Fan guardrails | Sized for **normie fan**, not degen default |

---

## Pitch one-liner

**Fomo** = mainstream onramp + social tape, with a **thin** pro trader layer feeding the feed.

**GroundCover** = **official fan coin page** optimized for **watchers + normie fans**, with rules and practice — not “mostly experienced memecoin traders.”

---

**Last updated:** 2026-09-17
