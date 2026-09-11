# GroundCover — attorney brief (pre-launch)

One-page summary for an initial **securities / crypto regulatory** consult (and follow-up **money transmission** review if card deposits are discussed). Not legal advice — factual product description as of doc date.

**Related:** `docs/LAUNCH-RULES.md` (creator policy) · `docs/MONETIZATION.md` (fees & tiers) · `docs/GROUNDCOVER.md` (internal product context) · `docs/DEPOSITS_SETUP.md` (Stripe → SOL, if relevant)

---

## Identity

| Field | Value |
|-------|--------|
| **Product name** | GroundCover |
| **Staging URL** | `https://groundcover-five.vercel.app` |
| **Stack** | Next.js (Vercel), Auth.js, Solana wallet adapter, Jupiter swaps |
| **Entity** | _[Founder: fill in — LLC name, state, or individual]_ |
| **Stage** | Pre–first public creator token launch; roster talks (creators / managers) in progress |

---

## What GroundCover is

A **web application** (optional iOS WebView shell) where:

- **Fans** connect a **self-custody** Solana wallet (e.g. Phantom) to discover and trade **creator-linked tokens** launched through our **verified launch flow**, with a **trust/safety panel** and **fan-side purchase limits** (“stack / support,” not marketed as guaranteed investment returns).
- **Creators** (“Rap Dev” lane) apply, get **admin approval**, then use a **launch wizard** to deploy a token with **disclosed parameters** (supply, creator allocation, vesting schedule, launch-day wallet caps, affiliated-wallet disclosure).
- **GroundCover** provides software, registration, and UX — **not** mint authority or a hidden token allocation. Revenue model includes a **small SOL platform fee** on swaps (Jupiter platform fee to operator wallet), not a undisclosed “dev bag.”

**Positioning:** Official **artist / influencer / meme-original** coin with **fan guardrails**, vs anonymous Pump-style deploys. Creators may promote via bio link or short ads; launches are intended to be **staggered**, not simultaneous mass drops.

---

## What we are not

- **Not** the token issuer — launch wallet is the **creator’s** wallet.
- **Not** custodian of user private keys — users sign transactions in their wallet.
- **Not** promising price appreciation, ROI, or “buy before the stream” in written launch rules (creators contractually discouraged from that language — _to be formalized with counsel_).

---

## Primary user flows

1. **Fan:** Sign in (Google OAuth) → connect wallet → discover (market bubbles, feed, leaderboard, hoarding views) → token detail → swap/stack via **Jupiter** (server assists with quote/build; user signs).
2. **Creator:** Spotify artist verification request → **admin approve** → `/launch` wizard → on-chain mint + register launch → add liquidity / attest LP lock → “verified” when checks complete.
3. **Admin:** Creator approval, launch registry, optional Stripe Connect for **operator** payout tooling (platform fees), not fan bank accounts.

---

## Fan and creator protections (product)

Documented in `docs/LAUNCH-RULES.md`; **top rules enforced** in launch wizard + `/api/launch` + trade UI where applicable:

| Rule | Summary |
|------|---------|
| Creator allocation | Capped (~10–12% policy; long vesting — **30-day cliff, 1-year** schedule on recommended/enforced preset) |
| Affiliated wallets | Mods/friends disclosed at launch; combined hold cap; insider buy/sell restrictions in app |
| Launch day | Small per-wallet caps; premiere gate before buys; 24h+ launch window with limits |
| Supply | Fixed **1B**; mint authority revoked on deploy |
| One official coin | One live official coin per creator identity (product + policy) |

**Limits we disclose:** Cannot prevent **anonymous sybil wallets** or on-chain bundling; affiliated disclosure and fan caps reduce **insider** narrative risk, not all sniping.

**On-chain maturity:** Full automated on-chain vesting (e.g. Streamflow) and LP lock verification are **partially** attested / in progress — not claimed as fully trustless yet.

---

## Money and custody (counsel focus)

| Flow | Description |
|------|-------------|
| **Swaps (primary)** | User wallet ↔ DEX via Jupiter; GroundCover may take **PLATFORM_FEE_BPS** to **PLATFORM_FEE_WALLET**. |
| **Card → SOL (optional)** | Stripe Checkout; operator **treasury hot wallet** sends SOL to user — see `docs/DEPOSITS_SETUP.md`. May be **disabled** for first launch. |
| **Admin Stripe Connect** | Operator fee off-ramp / bank linking at `/admin/payouts` — not fan deposit custody as a bank product. |

**Question for counsel:** Does wallet-only v1 vs enabling card deposits change **MSB / money transmission** or other licensing exposure?

---

## Distribution and partners

- Creators drive traffic (bio, ads) to **their** token page on GroundCover.
- **Pump.fun** (or similar) partnership discussed as **non-exclusive** co-distribution only if launch rules remain intact — not required for v1.
- Multiple verticals (e.g. rap, looksmaxxer) share **one app** with category tags; **2–3 “main” launches per month** target operationally.

---

## Data and infrastructure notes

- Launch and user registry may use **Supabase** in production; some Vercel deployments historically used **ephemeral `/tmp`** storage — real launches intended to use durable DB.
- Auth: Google OAuth; admin allowlist via env.
- iOS: Capacitor loads web app; swaps may open externally for App Store policy.

---

## Questions for initial consult

1. **Securities:** Risk that **named influencer/creator tokens** + our **verify/promote/curate** role is treated as facilitating an **investment contract** (Howey) or similar outside the US.
2. **Platform liability:** If a fan **loses money trading**, exposure for **platform** vs **creator** when we show trust badges and verified launch registry.
3. **Promo / FTC:** Required **disclosures** for paid creator posts (“stack my coin”), prohibited claims, and whether **creator agreement** should shift compliance duties.
4. **Broker-dealer / exchange:** Whether our swap routing + launch registry implicates **broker-dealer, exchange, or ATS** concepts (we believe we are non-custodial software — confirm).
5. **Money transmission:** Wallet-only path vs **Stripe → SOL treasury** path.
6. **Minimum documents** before **first** creator launch: ToS, risk disclaimer, creator launch agreement, privacy policy — templates vs custom.
7. **Roster scale:** Any difference between **signing** many creators vs **launching** many tokens in a short window.

---

## Suggested follow-up materials to send

- This file (`docs/ATTORNEY-BRIEF.md`)
- First ~2 pages of `docs/LAUNCH-RULES.md` (“For creators” + glossary)
- One-page **money flow** diagram (fan wallet, Jupiter, platform fee wallet, optional Stripe treasury)
- Sample **allowed** vs **prohibited** creator promo copy

---

## Contact

| | |
|---|---|
| **Founder** | _[Name, email, phone]_ |
| **Entity** | _[Legal name]_ |

**Last updated:** 2026-09-10
