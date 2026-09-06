# Card deposits setup (debit/credit → SOL → Phantom)

This guide is for **you** (the site owner), not your users. Fans click **Add SOL** in the app; you configure Stripe and a treasury wallet below.

## Do you have to be 18+ for Stripe?

**Yes.** In the US and most countries, the person creating the Stripe account must be **at least 18** and able to sign a legal contract. Stripe will ask for:

- Legal name and date of birth
- Home address
- Last 4 of SSN (US) or local tax ID
- Bank account for payouts (where Stripe sends your money)

If you are under 18, you cannot officially activate Stripe on your own account. Options:

1. **Wait until 18** and use Phantom/Jupiter on-ramps in the meantime (no card flow in-app)
2. **Parent/guardian or business entity** owns Stripe (they assume legal/tax liability — get proper advice)
3. **Soft launch without deposits** — app works with wallet-only funding

Stripe Connect (artist payouts at `/admin/payouts`) has the same age requirement.

---

## What you need before going live

| Item | Why |
|------|-----|
| Stripe account (18+) | Collect card payments |
| `STRIPE_SECRET_KEY` | Server creates Checkout sessions |
| `STRIPE_DEPOSIT_WEBHOOK_SECRET` | Confirms payment + triggers SOL send |
| `TREASURY_WALLET_SECRET` | Hot wallet that sends SOL to users |
| **SOL in treasury** | ~5 SOL soft launch, more if traffic spikes |
| `RPC_URL` | Server signs and sends transactions |
| Supabase migration `005_deposits.sql` | Persist deposit records (recommended) |

---

## Step 1 — Create Stripe account

1. Go to [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register)
2. Complete identity verification (18+ required)
3. **Developers → API keys** → copy **Secret key** → `STRIPE_SECRET_KEY` in `.env.local`

Use **Test mode** first (toggle in Dashboard). Test card: `4242 4242 4242 4242`.

---

## Step 2 — Deposit webhook

1. Stripe Dashboard → **Developers → Webhooks → Add endpoint**
2. URL: `https://YOUR_DOMAIN/api/deposits/webhook`
3. Events to listen for:
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `charge.refunded`
4. Copy **Signing secret** → `STRIPE_DEPOSIT_WEBHOOK_SECRET`

Local testing with Stripe CLI:

```bash
stripe listen --forward-to localhost:3000/api/deposits/webhook
# Copy the whsec_... value into STRIPE_DEPOSIT_WEBHOOK_SECRET
```

---

## Step 3 — Treasury wallet

Generate a **new** Solana keypair (do not reuse your personal wallet):

```bash
solana-keygen new --outfile treasury.json --no-bip39-passphrase
```

Fund it with SOL on mainnet (start with **~5 SOL** for testing with friends).

Add to `.env.local` either:

- JSON array from `treasury.json` contents, or
- Base58 secret string

```bash
TREASURY_WALLET_SECRET='[1,2,3,...]'
```

**Never commit this key.** Server-only env var.

---

## Step 4 — Database

Run in Supabase SQL editor (or `supabase db push`):

- `supabase/migrations/005_deposits.sql`

---

## Step 5 — Env vars (copy to `.env.local`)

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_DEPOSIT_WEBHOOK_SECRET=whsec_...
TREASURY_WALLET_SECRET=[...]
RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_KEY
DEPOSIT_FEE_BPS=400          # 4% processing fee
DEPOSIT_MAX_USD_CENTS=10000  # $100 max per deposit
DEPOSIT_DAILY_MAX_USD_CENTS=20000  # $200/day per user
```

Redeploy (Vercel) with the same vars in **Production** environment.

---

## Step 6 — Test flow

1. Log in to GroundCover
2. Connect Phantom
3. **Vault → Add SOL** (or header **Add** next to wallet)
4. Pick $25 → Stripe Checkout → test card `4242 4242 4242 4242`
5. Return to `/vault?deposit=success&id=...`
6. Banner should show **Sending SOL** then **Complete**
7. Confirm SOL in Phantom and on [Solscan](https://solscan.io)

---

## Debit cards vs gift cards

| Payment type | Expected result |
|--------------|-----------------|
| Bank debit card | Usually works |
| Credit card | Usually works |
| Visa/Mastercard **gift card** | Often **declined** (prepaid blocked) |
| Cash App / virtual cards | Mixed |

Stripe decides accept/decline — not Phantom. Do not promise gift cards in marketing.

---

## Money you should put behind it

| Stage | Treasury SOL | USD reserve (chargebacks) |
|-------|--------------|---------------------------|
| Friends-only test | 2–5 SOL | $500 |
| Small launch | 10–25 SOL | $1,000–2,000 |

Stripe pays out to your bank on a delay (days). You send SOL **immediately**, so treasury float matters.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| "Card deposits not enabled" | Set `STRIPE_SECRET_KEY` |
| Payment succeeds, no SOL | Check `TREASURY_WALLET_SECRET`, treasury balance, `RPC_URL`, webhook logs |
| Webhook 400 | Wrong `STRIPE_DEPOSIT_WEBHOOK_SECRET` |
| "Daily limit reached" | Raise `DEPOSIT_DAILY_MAX_USD_CENTS` or wait until tomorrow |

Webhook logs: Stripe Dashboard → Developers → Webhooks → your endpoint → recent deliveries.

---

## API routes (reference)

- `GET /api/deposits/config` — public config / enabled flags
- `POST /api/deposits/checkout` — start Stripe session (auth required)
- `GET /api/deposits/[id]` — poll deposit status
- `POST /api/deposits/webhook` — Stripe only

---

## Legal note (not legal advice)

Accepting cards and sending crypto may have **money transmission / MSB** implications depending on where you live. Talk to a lawyer before marketing this broadly. Start with low caps and logged-in users only.
