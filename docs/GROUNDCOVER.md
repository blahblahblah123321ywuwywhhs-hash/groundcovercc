# GroundCover — Master Context

**Read this first.** Single source of truth for the project. Old chat history is optional background.

| | |
|---|---|
| **Local path** | `~/Projects/memecoin-terminal` |
| **GitHub** | `groundcovercc` (via GitHub Desktop) |
| **Live URL** | `https://groundcover-five.vercel.app` |
| **Stack** | Next.js 16 · Auth.js v5 · Solana · Jupiter · Capacitor iOS |
| **Brand name** | **GroundCover** (`BRAND_NAME` in `src/lib/constants.ts`) |
| **Bundle ID** | `com.groundcover.app` (keep lowercase — don’t change) |

---

## What it is

Rapper memecoin terminal for mainstream fans — artist-owned coins, not anonymous dev rugs.

- **Trade** — verified launch feed, token pages, Jupiter swaps (web)
- **Feed** — big moves news board (`/feed`)
- **Leaderboard** — most hoarded coins / top holders by $ (`/leaderboard`)
- **Premiere** — countdown launches + follow Rap Dev drops (`/premiere`)
- **Demo Coin** — TradingView-style chart + holder board + **audience map** (Fomo benchmark vs fan-first target) (`/demo`) · `docs/AUDIENCE-PERSONAS.md`
- **My Vault** — stack-style holdings from quick buys
- **Stack Exchange** *(planned)* — collector listings (Roblox-style), opens **after launch week**; full lane on graduation. See `docs/STACK-EXCHANGE.md`. **Day 1 = pool only.**
- **Launch rules** — creators (rappers, looksmaxxers, meme originals), fan-sided caps, Pump.fun deal sketch. See `docs/LAUNCH-RULES.md`.
- **Rap Dev** — launch wizard; Spotify verification + admin approval (admins bypass approval)
- **Trust panel** — fixed 1B supply, artist allocation, vesting, launch partner
- **iOS** — Capacitor WebView loads live Vercel URL; swaps open externally (App Store safe)

---

## Allocation timeline (core product rule)

| Stakeholder | % | Notes |
|-------------|---|--------|
| Community (LP) | **88%** | Fans buy fair |
| Rapper | **10%** | Vested, max 15% cap in app |
| Launch partner | **2%** | Optional, advisory only, max 3% |
| GroundCover | **0% tokens** | Take SOL launch fee instead |

**Day 0:** LP live, insiders locked, max wallet 2% for 24h, mint revoked  
**Days 1–7:** Cliff — no insider sells  
**Days 8–97:** Linear vest (~90d)  
**Day 97+:** Fully vested; LP lock separate (6–12mo)

Full timeline in sections below (unchanged from original spec).

---

## Production deploy (Vercel)

Web app must be deployed before iOS production builds. iOS app = native shell loading this URL.

### Vercel env vars (Production — project tab, NOT Shared)

| Key | Value |
|-----|--------|
| `AUTH_SECRET` | `openssl rand -hex 32` (same in [`.env.local`](../.env.local)) |
| `AUTH_GOOGLE_ID` | From Google Cloud |
| `AUTH_GOOGLE_SECRET` | From Google Cloud |
| `AUTH_URL` | `https://groundcover-five.vercel.app` |
| `NEXT_PUBLIC_APP_URL` | Same `.vercel.app` URL |
| `ADMIN_EMAILS` | Comma-separated Google emails for `/admin` + auto Rap Dev access |
| `PLATFORM_FEE_BPS` | Trade fee in basis points (default `30` = 0.30%) |
| `PLATFORM_FEE_WALLET` | Solana wallet that receives Jupiter platform fees |
| `STACK_EXCHANGE_ESCROW_SECRET` | Base58 or JSON byte array for Stack Exchange escrow wallet (server-only) |
| `CRON_SECRET` | Bearer token for `/api/cron/*` graduation + genesis sunset jobs |
| `STRIPE_SECRET_KEY` | Optional — Stripe Connect for admin bank linking at `/admin/payouts` |
| `SPOTIFY_CLIENT_ID` | Optional — artist name/followers via Spotify Web API |
| `SPOTIFY_CLIENT_SECRET` | Optional — pair with client ID above |

**After any env change → Redeploy.** Push code separately triggers auto-deploy.

### Google OAuth (must match exactly)

**Client ID** in Vercel must be the same OAuth client you edit in Google Cloud.

**Authorized JavaScript origins:**
```
https://groundcover-five.vercel.app
```

**Authorized redirect URIs:**
```
https://groundcover-five.vercel.app/api/auth/callback/google
http://localhost:3000/api/auth/callback/google
```

**NOT** `https://vercel.com/ground-cover` — that’s the dashboard, not your app.

**OAuth consent screen:** If app is in **Testing**, add your Gmail as a **test user**.

### Auth troubleshooting

| Error | Fix |
|-------|-----|
| `MissingSecret` | `AUTH_SECRET` missing on Vercel Production → redeploy |
| `redirect_uri_mismatch` | Redirect URI must match `/api/auth/callback/google` on exact `.vercel.app` domain |
| `error=Configuration` | Same as MissingSecret |
| `/api/auth/providers` 500 | Auth env broken |
| `/api/auth/providers` shows `"google"` | Auth OK |

Debug endpoint (temporary): `/api/debug/env` — shows `hasAuthSecret: true/false` without exposing values.

### Vercel filesystem fix

Launch registry uses `/tmp/groundcover/` on production (not `/var/task/data`).  
File: `src/lib/launch/registry.ts` — `NODE_ENV === "production"` → `/tmp`.

User registry (Rap Dev approvals) uses the same `/tmp/groundcover/users.json` pattern.  
File: `src/lib/users/registry.ts` — ephemeral on Vercel until a real DB is added.

Launch data in `/tmp` is **ephemeral** — need DB (Supabase) before real production launches.

---

## Rap Dev approval + Admin

### Two separate roles

| Role | Route | Who gets it |
|------|-------|-------------|
| **Admin** | `/admin` | Emails in `ADMIN_EMAILS` (exact Google login match) |
| **Rap Dev** | `/launch` | Spotify-approved users **or** any admin email (auto-bypass for testing) |

Admin links (**Admin**, **Launch Token**) appear in the sidebar/header only for admin accounts — not shown to regular users.

### Rap Dev flow (regular users)

1. Click **Rap Dev** → paste Spotify artist URL
2. App fetches **monthly listeners** (scraped from public Spotify page)
3. Request saved as `pending` in user registry
4. Admin opens **`/admin`** → Approve or Reject
5. Approved user enters Rap Dev mode → `/launch`

### Admin setup (required on Vercel Production)

Add to Vercel Production and [`.env.local`](../.env.local):

```
ADMIN_EMAILS=your@gmail.com
```

**Critical:**
- Must be the **exact** Google account email you sign in with (check via `/api/me/access` while logged in if unsure)
- Must be on **Vercel Production** tab — `.env.local` only affects local dev
- After env change → **Redeploy** → sign out → sign in again

### Admin troubleshooting

While logged in, open `/api/me/access` in the browser. Returns JSON:

- `isAdmin: true/false`
- `email` — must match `ADMIN_EMAILS`
- `adminEmailsConfigured` — must be `1` or more on production
- `hint` — explains mismatch if admin fails

### Spotify notes

- Official Spotify Web API does **not** expose monthly listeners — app scrapes public artist page HTML
- Optional `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` improve artist name, image, followers
- `GET /api/spotify/artist?url=...` (authenticated)

### Key files

| File | Purpose |
|------|---------|
| `src/lib/spotify/client.ts` | Parse artist URL/ID, fetch monthly listeners |
| `src/lib/users/admin.ts` | `ADMIN_EMAILS` parsing, `canAccessRapDev()` |
| `src/lib/users/session-email.ts` | Resolve email from session + user registry |
| `src/app/api/users/rap-dev/route.ts` | Submit + check Rap Dev request |
| `src/app/api/admin/users/route.ts` | Admin list/approve/reject |
| `src/app/api/me/access/route.ts` | Debug access status (no UI — URL only) |
| `src/components/admin/AdminPanel.tsx` | Admin UI |
| `src/components/auth/RapDevVerificationDialog.tsx` | User-facing verification dialog |
| `src/auth.config.ts` + `src/auth.ts` | Split for Edge middleware vs Node auth |
| `src/middleware.ts` | Auth gates, admin/`/launch` bypass for admins |

---

## Platform trade fee

Jupiter platform fee on in-app swaps (default **0.30%**).

| Env var | Purpose |
|---------|---------|
| `PLATFORM_FEE_BPS` | Fee in basis points (`30` = 0.30%) |
| `PLATFORM_FEE_WALLET` | Your Solana wallet — fees route here via Jupiter |

Set both on Vercel Production + `.env.local`. Fee line shows in swap panel when enabled.

Files: `src/lib/platform-fee.ts`, `src/lib/jupiter.ts`, `src/app/api/swap/route.ts`

---

## Payouts & earnings (admin)

**Path:** `/admin/payouts` (admin only, tab under Admin)

| What | How |
|------|-----|
| **Swap fee revenue** | SOL sent on-chain to `PLATFORM_FEE_WALLET` via Jupiter — shown live in admin |
| **Bank account** | Stripe Connect Express onboarding — secure, we never store routing/account numbers |
| **Fiat path** | Swap SOL → USD on an exchange, then withdraw to your connected bank (or use Stripe dashboard for future fiat flows) |

| Env var | Purpose |
|---------|---------|
| `STRIPE_SECRET_KEY` | Stripe secret key from dashboard → Connect enabled |

Files: `src/lib/payouts/*`, `src/app/api/admin/payouts/*`, `src/components/admin/PayoutsPanel.tsx`

**Note:** Jupiter fees cannot go directly to a credit card or bank — they are crypto on Solana. The admin page shows wallet balance + bank linking for the off-ramp step.

---

## Sidebar routes

| Tab | Path |
|-----|------|
| Trade | `/` |
| Feed | `/feed` |
| Leaderboard | `/leaderboard` |
| Premiere | `/premiere` |
| Demo Coin | `/demo` |
| My Vault | `/vault` |
| Launch Token | `/launch` (Rap Dev mode or admin) |
| Admin | `/admin` (admin only) |
| Payouts | `/admin/payouts` (admin only) |

Nav config: `src/lib/navigation.ts`  
Feed/leaderboard/premiere use demo data + merge live verified launches where available. User registry + launches on Vercel `/tmp` are **ephemeral** until Supabase.

---

## Git workflow (user uses GitHub Desktop)

1. Edit code locally
2. **Commit → Push origin** in GitHub Desktop
3. Vercel auto-deploys from GitHub
4. **Redeploy alone does NOT pick up local-only changes** — must push first

No SSH/password git needed if using GitHub Desktop.

---

## Local dev

```bash
cd ~/Projects/memecoin-terminal
cp .env.example .env.local   # then edit .env.local
npm run dev                  # http://localhost:3000
```

Open [`.env.local`](../.env.local) in Cursor (**Cmd+P** → `.env.local`). Hidden in Finder — **Cmd+Shift+.**

---

## iOS / Xcode (when ready)

**No $99 Apple Developer account needed for simulator.**

```bash
export CAPACITOR_SERVER_URL=https://groundcover-five.vercel.app
export NEXT_PUBLIC_APP_URL=https://groundcover-five.vercel.app
npm run ios:prod:sync
npm run cap:open:ios
```

Xcode → pick iPhone simulator → ▶ Run. No `npm run dev` needed for production URL mode.

Local dev mode: Terminal 1 `npm run dev`, Terminal 2 `npm run ios:dev` (localhost).

See `docs/APP_STORE_CHECKLIST.md` for TestFlight / App Store (enroll $99 later).

---

## Typography & branding

Fonts live in `public/fonts/`:

| File | CSS class | Used for |
|------|-----------|----------|
| `Boring Time.otf` | `.font-boring-time` | User, Rap Dev (mode picker, header toggle, verification dialog title) |
| `bookmark.ttf` | `.font-bookmark` | Trade, My Vault (sidebar), Select Wallet button |

Font definitions: `src/app/globals.css`  
**Filename matters** — `Boring Time.otf` has a space → URL is `/fonts/Boring%20Time.otf`

Wallet button: `rounded-xl`, Bookmark font via `.wallet-adapter-button` in globals.css.

---

## UI — edit these files yourself

| What | File |
|------|------|
| Brand name constant | `src/lib/constants.ts` → `BRAND_NAME` |
| Sidebar nav | `src/lib/navigation.ts`, `src/components/layout/Sidebar.tsx` |
| Sidebar Trade / Feed / etc. | `src/components/layout/Sidebar.tsx` |
| User / Rap Dev toggle | `src/components/auth/UserMenu.tsx` |
| Mode picker cards | `src/app/(auth)/select-mode/page.tsx` |
| Rap Dev email dialog | `src/components/auth/RapDevVerificationDialog.tsx` |
| Select Wallet button | `src/components/layout/Header.tsx` + `globals.css` |
| Fonts / colors global | `src/app/globals.css` |
| Login page | `src/app/(auth)/login/page.tsx` |
| Verification email | `src/lib/constants.ts` → `RAP_DEV_VERIFICATION_EMAIL` |

**Not Google Slides** — it’s code. Push after edits to update Vercel.

Rap Dev dialog uses **React portal** to `document.body` (fixes centering — header `backdrop-blur` broke `fixed` positioning).

---

## Key architecture

- **Artist owns launch** — not platform dev
- **Fixed 1B supply** — `FIXED_TOKEN_SUPPLY` in `src/lib/launch/constants.ts`
- **Rap Dev** — Spotify submit → admin approve; admins auto-access `/launch`
- **Verified feed** — `data/launches.json` locally; `/tmp/groundcover/` on Vercel
- **User registry** — `data/users.json` locally; `/tmp/groundcover/users.json` on Vercel
- **Platform fee** — Jupiter referral fee to `PLATFORM_FEE_WALLET`
- **iOS v1** — companion app; external Jupiter for swaps (App Review safe)
- **No production DB yet** — need Supabase before real launches at scale

---

## Built vs not built

**Done:** Auth + Google OAuth, Vercel deploy, verified feed, trust panel, vault, launch wizard, Rap Dev Spotify gate + admin approval UI, admin auto-access, platform swap fee, Feed/Leaderboard/Premiere/Demo tabs, TradingChart (custom candles), premiere follow notifications (localStorage), Capacitor iOS shell, fonts/branding

**Not done:** Supabase for users/launches (Vercel `/tmp` is ephemeral), on-chain LP lock automation, on-chain vesting (Streamflow), live holder indexer (leaderboard/feed mostly demo data), App Store submission, app icons polish

---

## Roles (keep separate)

| Who | Control coin? |
|-----|----------------|
| Rapper | Yes — launch wallet |
| Community | No — buyers |
| Launch partner | No — advisory, disclosed |
| GroundCover | No admin keys — SOL fees only |

---

## Timeline (full)

### Phase 0 — Before launch
Rap Dev approval, partner disclosed, allocation public, liquidity plan ready.

### Phase 1 — Day 0
880M LP, rapper/partner locked, SOL fee collected, mint revoked, max wallet 2% for 24h.

### Phase 2 — Days 1–7
Cliff — insiders locked, community trades.

### Phase 3 — Days 8–97
Linear vest for rapper/partner (~90d).

### Phase 4 — Day 97+
Insiders can sell vested tokens; LP lock expires separately.

---

## Rule of thumb

> Community ~85–90%. Rapper ~10% locked. Partner ~1–2% if needed. GroundCover takes SOL, not a secret bag.

---

## Related docs

- `docs/ATTORNEY-BRIEF.md` — one-page summary for legal consult (pre-launch)
- `docs/PITCH.md` — investor / creator pitch + “some will say” rebuttals
- `docs/AUDIENCE-PERSONAS.md` — Fomo benchmark vs GroundCover fan-first mix (wired in `/demo`)
- `docs/MONETIZATION.md` — revenue streams (fees, tiers, SaaS, Stack Exchange)
- `docs/LAUNCH-RULES.md` — creator / fan launch policy
- `docs/APP_STORE_CHECKLIST.md` — iOS / TestFlight steps
- `README.md` — quick start only
