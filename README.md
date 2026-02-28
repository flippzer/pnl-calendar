# PNL Calendar

Consolidated P&L tracker for Solana traders across multiple wallets and trading terminals.

## What it does

PNL Calendar aggregates trading data from multiple Solana wallets into a single calendar-based P&L view. It accounts for all fee layers — platform fees per terminal (Axiom, Bloom, Terminal by Padre), on-chain gas fees, and priority/bribe fees — to display your true net profit and loss. Trades are fetched directly from the blockchain via Helius, parsed, and attributed to the correct terminal automatically. Daily, weekly, and monthly P&L summaries are computed and displayed in a calendar heatmap with detailed breakdowns.

## Prerequisites

- **Node.js** >= 20
- **pnpm** (latest)
- **Supabase account** — free tier is enough. Used as the PostgreSQL database.
- **Helius account + API key** — Helius provides enhanced Solana RPC and transaction parsing APIs. PNL Calendar uses it to fetch and parse wallet transaction history from the blockchain.

## Installation

```bash
git clone <repo-url> pnl-calendar
cd pnl-calendar
pnpm install
cp .env.example .env
```

## Environment variables

Edit `.env` and fill in each variable:

| Variable | Description | Where to get it |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Supabase dashboard → Project Settings → Database → Connection string (URI). Format: `postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres` |
| `NEXTAUTH_URL` | Base URL of the app | `http://localhost:3000` for local dev |
| `NEXTAUTH_SECRET` | Random secret for NextAuth session signing (min 32 chars) | Generate with `openssl rand -base64 32` |
| `HELIUS_API_KEY` | API key for Helius Solana RPC | Sign up at [helius.dev](https://helius.dev), create a project, copy the API key |
| `MAX_WALLETS_PER_USER` | Max wallets a user can add | Default: `10` |
| `SYNC_BATCH_SIZE` | Number of transactions fetched per Helius API call | Default: `50` |
| `PRICE_CACHE_TTL_SECONDS` | How long token prices are cached before re-fetching | Default: `300` (5 minutes) |

## Database setup

1. Create a new project at [supabase.com](https://supabase.com) (free tier works).
2. Go to **Project Settings → Database → Connection string** and select **URI**. Copy the connection string and paste it as `DATABASE_URL` in your `.env`.
3. Generate and apply migrations:

```bash
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

If the schema changes later, run the same two commands again to generate and apply new migrations.

## Running the app

**Development:**

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

**Production build:**

```bash
pnpm build
pnpm start
```

## First steps in the app

1. **Log in** — Connect your Solana wallet on the login page. Your wallet address becomes your identity.
2. **Add a wallet** — Go to the **Wallets** page and add one or more Solana wallet addresses you want to track. You can add up to 10 wallets (configurable via `MAX_WALLETS_PER_USER`).
3. **Configure terminal fees** — Go to the **Terminals** page. Add or edit terminal configurations for the trading platforms you use (Axiom, Bloom, Terminal by Padre, etc.). Set the correct fee percentage for each (typically 0.75%–1%). The app uses program IDs and fee recipients to auto-detect which terminal executed each trade.
4. **Trigger a wallet sync** — On the **Wallets** page, click the sync button on a wallet. This fetches all transaction history from Helius, parses trades, attributes terminals, computes fees, and builds your P&L. The calendar view will populate once syncing completes.

## Project structure

```
src/
├── app/
│   ├── (auth)/login/         # Login page (wallet connect)
│   ├── (dashboard)/          # Authenticated pages
│   │   ├── calendar/         # Calendar heatmap P&L view
│   │   ├── dashboard/        # Overview / summary page
│   │   ├── trades/           # Trade history list
│   │   ├── wallets/          # Wallet management
│   │   ├── terminals/        # Terminal fee configuration
│   │   └── settings/         # User settings (timezone, currency)
│   └── api/                  # Next.js Route Handlers
│       ├── auth/             # NextAuth endpoints
│       ├── wallets/          # CRUD + sync trigger
│       ├── trades/           # Trade queries
│       ├── terminals/        # Terminal config CRUD
│       ├── pnl/              # P&L calendar, summary, breakdown
│       └── prices/           # Token price lookups
├── components/ui/            # shadcn/ui components
├── config/                   # Environment validation (Zod)
├── lib/
│   ├── auth/                 # NextAuth config + adapters
│   ├── db/                   # Drizzle schema, migrations, client
│   ├── services/             # Business logic (sync, P&L calc)
│   ├── solana/               # Helius API client, tx parsing
│   ├── hooks/                # React Query hooks
│   ├── validators/           # Zod schemas for API validation
│   └── utils.ts              # Shared helpers
└── types/                    # TypeScript type definitions
```

## Troubleshooting

**DATABASE_URL connection errors**

- Make sure you're using the **URI** format from Supabase, not the individual host/port/user fields.
- If you see `ECONNREFUSED`, check that your Supabase project is active (free-tier projects pause after inactivity — go to the dashboard and unpause it).
- If using connection pooling (port `6543`), add `?pgbouncer=true` to the URL if you get prepared statement errors.

**Helius rate limiting**

- The free Helius tier has rate limits. If syncing fails with 429 errors, wait a minute and retry.
- Reduce `SYNC_BATCH_SIZE` in `.env` (e.g., to `25`) to make smaller requests.
- For heavy usage, upgrade to a paid Helius plan.

**Build errors related to missing env vars**

- The app uses lazy env validation — it won't fail at build time, but will crash at runtime if required vars are missing.
- Make sure `DATABASE_URL`, `NEXTAUTH_SECRET`, and `HELIUS_API_KEY` are all set before running the app.
- Run `pnpm build` to catch TypeScript errors before deploying.
