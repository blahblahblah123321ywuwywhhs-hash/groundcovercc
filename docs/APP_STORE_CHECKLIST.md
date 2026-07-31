# Groundcover iOS App Store Checklist

Use this as your end-to-end launch list. The repo is configured as an **App Store companion app**: discovery, trust checks, vault, and charts inside the app; **swaps open externally** in Jupiter/Phantom.

---

## Phase 0 — Accounts and legal (do first)

- [ ] Enroll in the [Apple Developer Program](https://developer.apple.com/programs/) (**Organization** account recommended, $99/year)
- [ ] Register a business entity name that matches what fans will see on the App Store
- [ ] Buy a domain for production (example: `groundcover.xyz`)
- [ ] Create a **Privacy Policy** URL (required by Apple and Google OAuth)
- [ ] Create **Terms of Service** + **Risk disclaimer** (memecoins are speculative; not investment advice)
- [ ] Decide App Store category: **Finance** (most honest) or **Entertainment** (discuss with lawyer)
- [ ] Prepare support email (shown on App Store listing)

---

## Phase 1 — Deploy the web app (required)

The iOS app loads your deployed site in a WebView. It is **not** a fully offline bundle.

- [ ] Deploy Next.js to **Vercel**, Railway, or similar
- [ ] Set production env vars:
  - [ ] `AUTH_SECRET`
  - [ ] `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`
  - [ ] `NEXT_PUBLIC_RPC_URL` (Helius/QuickNode recommended)
  - [ ] `NEXT_PUBLIC_APP_URL=https://your-domain.com`
- [ ] Add authorized redirect URI in Google Cloud Console:
  - [ ] `https://your-domain.com/api/auth/callback/google`
- [ ] Confirm HTTPS works and login flow completes on mobile Safari
- [ ] Smoke test: feed, token page, vault, launch page (Rap Dev)

---

## Phase 2 — Configure the iOS wrapper (on your Mac)

- [ ] Install **Xcode** from the Mac App Store
- [ ] Install Xcode Command Line Tools: `xcode-select --install`
- [ ] Install CocoaPods if prompted by Xcode/Capacitor
- [ ] Copy `.env.example` → `.env.local` for local web dev
- [ ] Set production URL before App Store builds:

```bash
export CAPACITOR_SERVER_URL=https://your-domain.com
export NEXT_PUBLIC_APP_URL=https://your-domain.com
```

- [ ] Install JS deps (if not done): `npm install`
- [ ] Sync iOS project: `npm run ios:prod:sync`
- [ ] Open Xcode: `npm run cap:open:ios`

---

## Phase 3 — Xcode project settings

In Xcode, select the **App** target:

### General
- [ ] **Display Name**: Groundcover
- [ ] **Bundle Identifier**: `com.groundcover.app` (or your owned reverse-DNS id)
- [ ] **Version**: 1.0.0
- [ ] **Build**: 1
- [ ] **Deployment Target**: iOS 15+ (or latest you support)
- [ ] **Devices**: iPhone (add iPad later if you want)

### Signing & Capabilities
- [ ] Select your Apple Developer Team
- [ ] Enable **Automatic Signing**
- [ ] Confirm provisioning profile resolves without errors

### App Icons & Launch Screen
- [ ] Add **1024×1024** App Store icon (no transparency, no rounded corners in source)
- [ ] Add icon set in `AppIcon.appiconset`
- [ ] Match splash background to `#030305` (already configured in Capacitor)

### Info.plist (important)
- [ ] Confirm `LSApplicationQueriesSchemes` includes schemes you open externally (Jupiter/Phantom/browser)
- [ ] Add user-facing description if you later request camera/photos (not needed now)
- [ ] For **local dev only**, localhost HTTP is enabled via `cleartext` in `capacitor.config.ts` — **use HTTPS in production**

---

## Phase 4 — Local testing on simulator/device

### Simulator quick loop
- [ ] Terminal 1: `npm run dev`
- [ ] Terminal 2: `npm run ios:dev`
- [ ] In Xcode, run on **iPhone 16** simulator
- [ ] Verify app loads `http://localhost:3000` (Mac must reach localhost)

### Real device (recommended before TestFlight)
- [ ] Connect iPhone via USB
- [ ] Select your device in Xcode → Run
- [ ] Trust developer certificate on phone (Settings → General → VPN & Device Management)

### Feature checklist in the app
- [ ] Login with Google works in WebView (if blocked, open login in Safari — see troubleshooting)
- [ ] **Trade** tab loads verified/search feed
- [ ] Token detail shows **Trust panel**
- [ ] **Buy in Jupiter** opens external browser (not in-app swap)
- [ ] **My Vault** loads connected wallet holdings (wallet may work best in Safari/Phantom)
- [ ] Rap Dev launch flow still web-only (expected for v1)

---

## Phase 5 — App Store–safe product scope (v1)

What this build **does** (good for review):
- [ ] Artist coin discovery
- [ ] Safety/trust checklist
- [ ] Charts and token metrics
- [ ] Vault / hoard view
- [ ] External trade buttons (Jupiter/DexScreener)

What this build **does not** do (on purpose):
- [ ] No in-app DEX swap execution
- [ ] No ICO/token sale checkout inside the app
- [ ] No anonymous dev wallets presented as owners

App Review notes (paste into App Store Connect):
> Groundcover is a companion app for discovering artist-launched tokens on Solana. The app does not execute cryptocurrency exchanges inside the app. Trading buttons open the user's external wallet/DEX (Jupiter). The app provides safety disclosures and portfolio viewing.

---

## Phase 6 — App Store Connect setup

- [ ] Create app in [App Store Connect](https://appstoreconnect.apple.com/)
- [ ] Name: **Groundcover**
- [ ] Subtitle: short fan-friendly line (example: "Artist coins, safety first")
- [ ] Keywords: artist, solana, memecoin, crypto, vault, discovery (avoid misleading terms)
- [ ] Screenshots (required sizes per iPhone models):
  - [ ] Feed / Trade screen
  - [ ] Trust panel screen
  - [ ] Vault screen
  - [ ] Token detail + external trade panel
- [ ] Age rating questionnaire (likely 17+ due to crypto/unrestricted web content)
- [ ] Privacy nutrition labels:
  - [ ] Collects email/name via Google sign-in
  - [ ] Wallet addresses processed for display (non-custodial)
- [ ] Upload **Privacy Policy URL**
- [ ] Add review contact + demo account if requested

---

## Phase 7 — TestFlight → App Store

- [ ] Archive in Xcode: **Product → Archive**
- [ ] Upload to App Store Connect
- [ ] Internal TestFlight testing (your Apple ID team)
- [ ] External TestFlight (optional, 10–20 fans)
- [ ] Fix crashes and login issues
- [ ] Submit for **App Review**
- [ ] Respond quickly if rejected (common for crypto apps)

---

## Phase 8 — If Apple rejects (common fixes)

| Rejection theme | Fix |
|-----------------|-----|
| Guideline 3.1.5 crypto exchange | Emphasize **no in-app trading**; show external browser flow in review video |
| Missing licenses | Keep v1 as discovery/portfolio; remove any swap wording in metadata |
| OAuth/login broken in WebView | Use Safari fallback login or ASWebAuthenticationSession |
| Misleading financial promises | Add bold risk disclaimers on token pages |
| ICO / securities concern | Remove "launch token" from iOS build marketing; keep launches web-only |

---

## Phase 9 — After launch

- [ ] Monitor crash reports in Xcode Organizer
- [ ] Set `CAPACITOR_SERVER_URL` to production before every native release
- [ ] Re-run `npm run ios:prod:sync` after native plugin changes
- [ ] Increment **Build** number for each upload
- [ ] Plan v2: WalletConnect mobile, push notifications, artist profiles

---

## Quick command reference (Mac)

```bash
# Local dev: web server + iOS simulator
npm run dev
npm run ios:dev

# Production sync before Archive
CAPACITOR_SERVER_URL=https://your-domain.com npm run ios:prod:sync
npm run cap:open:ios
```

---

## Troubleshooting

**Blank white screen in simulator**
- Is `npm run dev` running?
- Is `CAPACITOR_SERVER_URL` correct?
- For physical device, use your Mac LAN IP instead of `localhost` (example: `http://192.168.1.20:3000`)

**Google login fails in app**
- Test in Safari first
- Add production domain to Google OAuth authorized origins
- Consider opening `/login` externally for iOS v1

**Wallet connect unreliable in WebView**
- Expected on iOS; vault/trading may require Phantom app + external browser
- v1 positioning: app = discovery + trust; Phantom = trading

---

## Files added by this setup

| File | Purpose |
|------|---------|
| `capacitor.config.ts` | iOS app id + server URL |
| `public/capacitor-shell/index.html` | Native shell placeholder |
| `src/lib/native/platform.ts` | Native detection + external links |
| `src/components/trade/CompanionSwapPanel.tsx` | App Store–safe trade UI |
| `src/components/trade/NativeTradePanel.tsx` | Web vs native trade switch |
| `ios/` | Xcode project (generated by Capacitor) |

Good luck — ship TestFlight first, App Store second.
