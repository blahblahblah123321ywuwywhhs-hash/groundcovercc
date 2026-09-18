# GroundCover — monetization

How the platform makes money **without** taking creator token supply. Plain English for product, creators, and counsel follow-ups.

**Related:** `docs/ATTORNEY-BRIEF.md` · `docs/LAUNCH-RULES.md` · `docs/STACK-EXCHANGE.md` · `docs/GROUNDCOVER.md` · `docs/AUDIENCE-PERSONAS.md`

**Principle:** Charge for **services, routing, and marketplace** — not for a hidden bag or performance on token price.

**Audience:** Most visitors are **watchers**; revenue does **not** assume Fomo-like degen volume. See `docs/AUDIENCE-PERSONAS.md` (creator-side fees + Stack Exchange are the core engine).

---

## Revenue map (summary)

| Stream | Who pays | When | Status |
|--------|----------|------|--------|
| Jupiter platform fee | Fan (per swap) | Pool trade via app | **Live** (env-configured) |
| SOL fee at launch | Creator | Mint / go-live | **Policy** — enforce in wizard |
| Launch tiers (main vs standard) | Creator / manager | Per drop | **Policy** — Stripe or SOL invoice |
| Onboarding / verification fee | Creator | Before approved launch | **Planned** |
| Stack Exchange marketplace fee | Seller (deducted at sale) | After launch week | **Partial** (escrow lane exists) |
| Creator SaaS (monthly) | Creator / manager | While coin is live | **Planned** |
| Fan Plus (subscription) | Fan | Optional | **Planned** |
| Paid cosmetics / badges | Fan | Optional | **Planned** |
| Card deposit fee | Fan | Add SOL via Stripe | **Optional** (`DEPOSITS_SETUP.md`) |
| Partner rev share (e.g. Pump.fun) | Protocol | If deal signed | **Discussion only** |

GroundCover **does not** take a % of token supply (see `LAUNCH-RULES.md`).

---

## 1. Jupiter routing / platform fee (swap referral)

**What it is:** Jupiter aggregates DEX routes on Solana. Integrators can set **`platformFeeBps`** on quotes; a slice of **swap output** is sent to GroundCover’s wallet in the **same signed transaction** as the swap.

**Who effectively pays:** The trader receives slightly less output (or pays a slightly worse effective price). Disclose in the swap UI.

**Config (production):**

| Env var | Purpose |
|---------|---------|
| `PLATFORM_FEE_BPS` | Fee in basis points (`30` = **0.30%**) |
| `PLATFORM_FEE_WALLET` | Solana pubkey receiving fees |

**Code:** `src/lib/platform-fee.ts`, `src/lib/jupiter.ts`, `src/app/api/swap/route.ts`, admin earnings in `src/lib/payouts/`.

**Notes:**

- Only applies to swaps **routed through GroundCover** (not Jupiter.com direct).
- Fee lands in the **output mint** ATA (SOL or token depending on buy/sell).
- Keep bps **low** for fan positioning; this is not the primary “extract” lever.

**Default target:** `30` bps (0.30%) unless counsel/product revises.

---

## 2. SOL fee at launch

**What it is:** One-time **SOL payment** to GroundCover when a creator completes a verified launch (mint + registry + liquidity step). Alternative or add-on to fiat launch tier.

**Who pays:** Creator wallet (or manager on their behalf).

**Why:** Aligns revenue with **launch event**, not token allocation.

**Product rules:**

- Fee amount shown **before** final launch confirm.
- No launch registration without payment **or** admin waiver (test launches).
- Receipt / tx signature stored on launch record (when implemented).

**Default target:** _[Set in product — e.g. 1–5 SOL by tier]_ — not finalized in code doc.

**Status:** Policy; wire in launch wizard + `/api/launch` gate.

---

## 3. Launch tiers (main vs standard)

**What it is:** **Main launch** = full promo bandwidth (premiere board, notifications, liquidity checklist, GroundCover attention). **Standard launch** = verified + fair rules, lighter promo.

**Who pays:** Creator / manager — **flat fee** (Stripe invoice and/or SOL), not % of mcap or volume.

**Suggested packaging:**

| Tier | Fee model | Includes |
|------|-----------|----------|
| **Standard** | Low or $0 queue | Wizard, trust panel, fan guardrails |
| **Main** | Higher flat fee | Premiere slot, featured window, launch support |

**Disclosure:** Paid placement must be **obvious to fans** (e.g. “Featured launch — paid placement”) where FTC-style promo applies.

**Status:** Policy; billing TBD (Stripe primary for USD).

---

## 4. Onboarding / verification fee

**What it is:** One-time fee for Rap Dev approval path: identity/Spotify verification, affiliated-wallet workflow, creator one-pager acknowledgment.

**Who pays:** Creator before `/launch` unlock (or before first main drop).

**Status:** Planned.

**Default target:** _[Flat USD — e.g. $99–499 at scale]_ — set with counsel and ops cost.

---

## 5. Stack Exchange marketplace fee

**What it is:** After **launch week**, fans can list stacks on **Stack Exchange** (collector resale — see `STACK-EXCHANGE.md`). GroundCover takes a **% of the SOL sale** at settlement; **seller receives less** (sale amount minus platform fee minus network costs).

**Who pays:** Seller (deducted from proceeds). Optionally show fee on buyer checkout for transparency.

**Mechanics:** Escrow releases tokens to buyer and SOL to seller; platform fee routed to treasury/fee wallet in same flow (when fully wired).

**Default target:** _[e.g. 2.5%–5% of sale SOL]_ — enforce in `src/lib/stack-exchange/` settlement.

**Status:** Listings / RAP / escrow partially built; **marketplace fee %** to be configured and disclosed in UI.

**Do not:** Tie fee to token price appreciation narrative (“we win when you win”) — frame as **marketplace service**.

---

## 6. Creator SaaS (monthly)

**What it is:** **B2B subscription** (Stripe) for tools while the coin is live — **not** a bigger token cut or insider advantage.

**Who pays:** Creator or manager account.

**Example includes:**

- Holder / hoard analytics dashboard  
- Premiere page + countdown hosting  
- In-app announcements to followers  
- Stack Exchange tier (basic vs full) management  
- Lifecycle tools (sunset, Era II, archive)  
- Priority support  

**Example excludes (never sell via SaaS):**

- Higher creator allocation or shorter vesting  
- Uncapped affiliated wallets  
- Hidden promotion to fans  

**Free tier:** Token page + standard registry + trust panel after fair launch.

**Default target:** _[e.g. $49–199/mo by feature band]_ — TBD.

**Status:** Planned.

---

## 7. Fan Plus (subscription)

**What it is:** Optional **fan** subscription for convenience and cosmetics — **not** “unlock profit” or remove risk disclosures.

**Who pays:** Fan (Stripe).

**Example includes:**

- More artist follows / premiere alerts  
- Slightly higher **daily stack cap** (still bounded — not degen mode)  
- Badge flair / profile cosmetics bundle  

**Marketing rule:** Sell **experience**, not returns. Do not tie copy to “fans making money.”

**Status:** Planned.

---

## 8. Paid cosmetics / badges

**What it is:** One-off or bundle purchases for **non-trading** flex (genesis serial flair, launch-day frame, etc.). Does not change swap routes or allocation.

**Who pays:** Fan.

**Status:** Planned (badge system exists in part — see `src/lib/badges/`).

---

## 9. Card deposit fee (optional)

**What it is:** If **Add SOL** (Stripe → treasury → user wallet) is enabled, a **processing fee** on USD charged (see `docs/DEPOSITS_SETUP.md`).

**Who pays:** Fan.

**Status:** Optional feature; increases money-transmission review surface — discuss with counsel before scaling.

---

## 10. Partner revenue share (optional)

**What it is:** Non-exclusive deal with a launch partner (e.g. co-branded routing) where GroundCover receives a **share of their fee engine**, not token supply.

**Status:** Sketch in `LAUNCH-RULES.md` only; no live dependency.

---

## Disclosure checklist (UI / ToS)

- [ ] Swap panel: Jupiter **platform fee** line when enabled  
- [ ] Stack Exchange: **fee %** on list and buy confirm  
- [ ] Launch wizard: **SOL launch fee** and **tier** before mint  
- [ ] Creator checkout: **onboarding** and **SaaS** terms separate from token terms  
- [ ] Featured / main launch: **paid placement** label where required  
- [ ] Global: **not investment advice**; users can lose entire stack  

---

## Implementation priority (suggested)

1. **SOL launch fee** + **launch tier** gate in wizard (creator revenue early)  
2. **Stack Exchange fee** in escrow settlement (unique differentiator)  
3. **Onboarding fee** at Rap Dev approve  
4. **Creator SaaS** Stripe products  
5. **Fan Plus** + cosmetics after first successful drops  

---

## Code & env quick reference

| Area | Location |
|------|----------|
| Swap platform fee | `PLATFORM_FEE_BPS`, `PLATFORM_FEE_WALLET` |
| Stack Exchange | `src/lib/launch/stack-exchange.ts`, `src/lib/stack-exchange/` |
| Launch registry | `src/app/api/launch/route.ts`, `LaunchWizard.tsx` |
| Deposits fee | `src/lib/deposits/amounts.ts`, `getDepositFeeBps()` |
| Admin earnings | `/admin/payouts`, `src/lib/payouts/` |

---

**Last updated:** 2026-09-11
