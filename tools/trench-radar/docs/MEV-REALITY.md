# MEV bot — reality check (NFA)

This is **not** a build guide for sandwich bots or frontrunning strangers. It explains why “could you make an MEV bot?” is a different question from Trench Radar.

## Could one be built?

**Technically, yes** — on Solana people run:

- **Arb** — same asset, two pools, atomic profit after fees
- **Liquidations** — lending protocols
- **Jito bundles** — ordered txs with tips to validators
- **Sniping** — buying new pools (competes with hundreds of bots)

That requires: low-latency RPC (often paid), gRPC/shred streams, Rust or highly optimized Python, key management, simulation, capital, and **continuous** strategy changes as competitors adapt.

## Why it is not “radar + AI”

| Trench Radar | MEV / sniper |
|--------------|----------------|
| Read public feeds | Sub-second execution |
| No private keys in loop | Hot wallet, signing every block |
| Wrong = missed alert | Wrong = lost SOL + failed txs |
| Your labels help **you** | PnL is zero-sum vs other bots |

An “AI that spots coins” uses **your feedback**. An MEV bot fights **other machines** with infrastructure budgets.

## Risks

- **Financial** — tips, failed txs, rugs, honeypots
- **Legal / ToS** — pool interfaces, RPC providers, platform rules
- **Ethical** — sandwiching harms other traders; many builders avoid it on purpose
- **Security** — bot + key on same machine = huge attack surface

## What GroundCover / trench stack should do instead

1. **Alerts + human or semi-auto entry** (what you have).
2. **Optional later:** “prepare tx” simulation, position size caps, no blind send-all.
3. **MEV:** only if you explicitly want **arb on your own capital** with a separate audited repo — not bundled into radar.

## Bottom line

I can help you **roadmap execution safety** or **read-only chain analytics** for runner scoring. I will not treat “make an MEV bot” as a casual add-on to Trench Radar — it is a **competing product** that most solo devs lose money on without serious infra.
