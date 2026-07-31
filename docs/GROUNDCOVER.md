# Groundcover — Product Context

Single source of truth for what we're building. Everything else in old chat history is background noise unless it appears here.

**Repo:** `~/Projects/memecoin-terminal`  
**Stack:** Next.js 16, Auth.js (Google), Solana, Jupiter, Capacitor iOS companion

---

## What Groundcover is

A **rapper memecoin terminal** for mainstream fans — not anonymous dev rugs.

- **Artist-owned launches** — rapper wallet launches the coin; Groundcover sets rules, never holds mint authority
- **Fixed 1B supply** — mint authority revoked on deploy
- **Trust panel** — on-chain verification, LP lock status, vesting, optional launch partner disclosure
- **Trade + vault** — quick buy/sell on web; buys stack in My Vault
- **Rap Dev** — gated launch mode (email verification UI; manual approval not built yet)
- **iOS companion** — discovery, trust, vault, charts in-app; swaps open externally (App Store safe). See `docs/APP_STORE_CHECKLIST.md`

---

## Roles (keep separate)

| Who | Role | Control the coin? |
|-----|------|-------------------|
| **Rapper** | Face of the coin, owns launch wallet | **Yes** — their brand |
| **Community** | Fans on the open market | No — buyers, not insiders |
| **Launch partner** | Optional memecoin advisor | **No** — advisory only, disclosed wallet |
| **Groundcover** | Platform, contract, verification | **No admin keys** — take **fees**, not a hidden bag |

No anonymous **dev wallet** with a big allocation. Helpers are **launch partners** — public name, public wallet, small slice.

---

## Recommended split (1B fixed supply)

| Stakeholder | % | Tokens | Why |
|-------------|---|--------|-----|
| **Community** (LP + open market) | **88%** | 880M | Fans buy fair — most supply in the pool |
| **Rapper** | **10%** | 100M | Aligned with success, can't dump day 1 |
| **Launch partner** (optional) | **2%** | 20M | Pays advisor without "hidden dev" vibes |
| **Groundcover** | **0% tokens** | 0 | **SOL launch fee** instead (e.g. 1–2 SOL) |

Platform caps: artist max **15%**, partner max **3%**. Default preset target: **88 / 10 / 2**.

If a platform token slice is ever used: cap at **0.5–1%** with **longer vest** than the rapper. Default remains **fee-only**.

---

## Timeline

### Phase 0 — Before launch (T-7 to T-0)

- Rapper verified (Rap Dev approval)
- Launch partner disclosed on trust panel (if used)
- Allocation sheet public: who gets what %
- Liquidity plan ready (min SOL + LP lock)

### Phase 1 — Launch day (Day 0)

```
Community ──► 880M into liquidity pool (fans buy/sell immediately)
Rapper      ──► 100M locked in escrow (0 available)
Partner     ──► 20M locked in escrow (0 available)
Groundcover ──► Collect launch fee in SOL (not tokens)
```

Also on Day 0:

- Mint authority revoked (no more tokens can be printed)
- **Max wallet 2%** for first **24 hours** (anti-sniper)
- LP added and **locked** before "fully verified" status

### Phase 2 — Cliff (Days 1–7)

Nobody insider sells. Everything still locked.

```
Rapper:     [████████████████████] 0% claimable
Partner:    [████████████████████] 0% claimable
Community:  buys/sells freely on DEX
```

### Phase 3 — Vesting (Days 8–97)

Insider tokens unlock **linearly** over ~90 days (matches launch defaults: 7d cliff, 90d duration).

Rough unlock pace for **100M rapper tokens**:

| When | Rapper unlocked (approx) |
|------|--------------------------|
| Day 7 | 0 (cliff just ended) |
| Day 30 | ~25M |
| Day 60 | ~55M |
| Day 97 | 100M (fully vested) |

Partner's 20M follows the **same schedule**.

### Phase 4 — After vest (Day 97+)

- Rapper/partner can sell vested tokens — fans already knew the schedule
- Community traded the whole time
- LP stays locked until lock expiry (e.g. 6–12 months — separate from token vest)

---

## How Groundcover gets paid

**Best for trust:** no platform token allocation.

| Model | Fan perception |
|-------|----------------|
| **1–2 SOL launch fee** | "Platform charged for the tool" ✅ |
| **1% token bag** | "Platform is an insider" ⚠️ |
| **Hidden dev wallet** | Rug ❌ |

---

## Example launch (end-to-end)

**Artist:** Headline Rapper  
**Partner:** Memecoin advisor (optional)  
**Groundcover:** 1.5 SOL fee, 0% tokens

| Day | What happens |
|-----|----------------|
| **0** | Coin live, 880M in LP, rapper/partner locked, max wallet 2% for 24h |
| **1–7** | Promo, community trades, insiders locked |
| **8** | Vesting starts — tiny daily unlock |
| **30** | Rapper ~25% vested |
| **97** | Rapper/partner fully vested |
| **180+** | LP lock can expire (set longer than vest) |

---

## Rule of thumb

> **Community gets ~85–90%. Rapper gets ~10% locked. Partner gets ~1–2% locked if needed. Groundcover takes SOL, not a secret bag.**

---

## Built vs not built

**In the app today**

- Launch wizard, on-chain mint verification, trust panel, launch partner fields
- Settings checklist (per-metric toggles), vault, quick buy chips
- Capacitor iOS wrapper + companion swap panel

**Not built yet**

- Automated LP create/lock on-chain
- On-chain vesting program (Streamflow-style escrow)
- Working Rap Dev approval backend
- Production deploy + App Store submission
- 88/10/2 preset in launch wizard + public allocation timeline on token pages (optional next step)

---

## Dev commands

```bash
cd ~/Projects/memecoin-terminal
npm run dev                    # web at localhost:3000
npm run ios:dev                # Capacitor → Xcode (needs dev server)
CAPACITOR_SERVER_URL=https://your-domain.com npm run ios:prod:sync
```
