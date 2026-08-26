# Security checklist

## Secrets — never in frontend code

| Variable | Where | Safe in browser? |
|----------|--------|------------------|
| `RPC_URL` | Server only (Helius/QuickNode) | **No** |
| `INSIGHTX_API_KEY` | Server only | **No** |
| `AUTH_SECRET`, OAuth secrets | Server only | **No** |
| `RESEND_API_KEY` | Server only | **No** |
| `STRIPE_SECRET_KEY` | Server only | **No** |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | **No** |
| `CRON_SECRET` | Server / Vercel Cron | **No** |
| `STAGING_ACCESS_PASSWORD` | Server / middleware | **No** |
| `NEXT_PUBLIC_APP_URL` | Public | Yes |
| `NEXT_PUBLIC_INSIGHTX_EMBED_ID` | Public (embed partner id) | Yes |

**Do not use `NEXT_PUBLIC_` for paid RPC keys.** The wallet adapter uses Solana’s public RPC in the browser; heavy reads go through server routes using `RPC_URL`.

Use `src/lib/env/public.ts` for browser-safe env reads and `src/lib/env/server.ts` for secrets.

## Auth rate limits

| Action | Limit | Lockout |
|--------|-------|---------|
| Password login | 5 / 15 min per IP + email | 30 min |
| Email verification code | 8 / 10 min per IP + email | 20 min |
| Email code send | 6 / hour per IP + email | 1 hour |
| Registration | 8 / hour per IP | 30 min |
| Staging unlock | Same as login | 30 min |

## Staging / preview protection

Set on **Preview** deployments and any staging environment:

```bash
STAGING_ACCESS_PASSWORD=your-long-random-password
STAGING_PROTECTION=true   # optional; preview URLs auto-lock when password is set
```

Visitors hit `/staging-access` and receive an httpOnly cookie after posting the password to `/api/staging/unlock`.

Also enable **Vercel Deployment Protection** on preview branches in the Vercel dashboard.

## Supabase

1. Run `supabase/migrations/001_enable_rls.sql`
2. Store `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in Vercel **server env only**
3. Do **not** ship the service role key to Capacitor or client bundles
4. Prefer Next.js API routes over direct browser Supabase queries
5. In Supabase Dashboard → **Project Settings → API**, restrict anon key usage if you disable client access entirely

## Inspect Element

Users can always see network requests and public env vars. Security comes from:

- Keeping secrets on the server
- Authenticating API routes (middleware)
- Rate limiting auth endpoints
- RLS on database rows
- Locking staging/preview deployments
