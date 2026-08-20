# Stack Exchange (collector lane)

Plain-English plan. **Not live for new coins on day 1.** One market at launch; collector lane unlocks later.

---

## The simple version

**Day 1 (every coin):**

- Buy/sell on the **pool** (chart + Jupiter swap).
- Coins land in **My Stack** (your wallet).

**Later (not day 1):**

- **Stack Exchange** opens — like Roblox limited resales.
- No candle chart. Browse listings. Set a price. Wait for a buyer.
- Prices use **RAP** so nobody lists a coin for 1 million SOL.

---

## What is RAP?

**RAP = reference price for that coin** (not a separate crypto you buy).

- Starts from the pool price when Stack Exchange opens.
- Updates from recent collector sales.
- Listings must stay in a band (example: **0.25× to 4× RAP**).
- You still pay/receive **SOL** on-chain — RAP is the price ruler.

---

## When does Stack Exchange open?

| Stage | Pool (chart) | Stack Exchange |
|-------|----------------|----------------|
| **Launch week** (first ~24h) | ✅ Only way to trade | ❌ Closed |
| **After launch week** | ✅ Still open | ✅ **Basic** — 1 listing, tight RAP band |
| **Graduated (DrakeCoin)** | ✅ Still open | ✅ **Full** — more listings, wider band |
| **Genesis antique** | ❌ Chart frozen | ✅ **Collector-only** (antique lane you have today) |

**Rule:** never two equal markets on day one. Pool first. Stack Exchange is a perk / phase unlock.

---

## Hoarding vs trading

| | Pool | Stack Exchange |
|---|------|----------------|
| Vibe | Drop energy, chart | Stack merch, resell |
| User | "Support the artist" | "List my stack" |
| Exit | Instant (slippage) | Set ask, wait for buyer |

**My Stack** = what you own (real wallet).  
**Leaderboard** = social flex (real holder index later; preview today).

---

## Supply: 1 million (future v2 launches)

**Today:** fixed **1 billion** supply (already in code).

**Planned for new launches (v2):** **1 million** total — easier fan math ("I own 2,000 of 1M") and matches limited-edition feel.

Do not change supply for coins already minted. New template only when we flip the constant.

---

## Not built yet (v1 checklist)

- [ ] On-chain escrow for listings (antique offers today are off-platform P2P)
- [ ] RAP index + listing band enforcement
- [ ] UI tab on token page when tier ≠ `none`
- [ ] Wire `top10_hoarder` badge from real holder data
- [ ] 1M supply constant for v2 launch template

**Code hooks:** `src/lib/launch/stack-exchange.ts`

---

## One sentence pitch

> GroundCover launches on a pool like every memecoin app; after the drop, fans unlock Stack Exchange to resell like limited merch — priced in RAP, not day-trading a chart.
