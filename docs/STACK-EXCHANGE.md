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
| **First 7 days** | ✅ Only way to trade | ❌ Closed |
| **After week 1** | ✅ Still open | ✅ **Basic** — 1 listing, tighter RAP band (0.5×–2×) |
| **Graduated (DrakeCoin)** | ✅ Still open | ✅ **Full** — 5 listings, wider band (0.25×–4×) |
| **Genesis antique** | ❌ Chart frozen | ✅ **Collector-only** on Stack Exchange |

**Rule:** never two equal markets on day one. Pool first. Stack Exchange unlocks after **7 days**, then upgrades on graduation.

---

## Supply: 1 million (future launch template)

**Today:** fixed **1 billion** supply (already in code).

**Planned for new launches (v2 template):** **1 million** total — easier fan math. **Not** unlocked by graduation; it is a separate future mint template.

---

## Built in v1

- [x] Stack Exchange listings API with RAP band enforcement
- [x] Token page Stack Exchange panel (list + buy with SOL)
- [x] Buy flow verifies SOL payment on-chain, updates RAP from sales
- [x] 7-day unlock · basic tier · full tier on graduation · antique tier on Genesis seal
- [x] Escrow settlement (tokens in escrow on list · buyer pays SOL · auto-deliver tokens + pay seller)
- [ ] Wire `top10_hoarder` badge from real holder data
- [ ] 1M supply constant for v2 launch template

**Code hooks:** `src/lib/launch/stack-exchange.ts`

---

## One sentence pitch

> GroundCover launches on a pool like every memecoin app; after the drop, fans unlock Stack Exchange to resell like limited merch — priced in RAP, not day-trading a chart.
