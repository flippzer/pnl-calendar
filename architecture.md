# PNL Calendar — Architectural PRD

> **Version:** 1.0.0
> **Date:** February 28, 2026
> **Status:** Draft

---

## 1. Project Overview

**PNL Calendar** is a web application that centralizes trading performance data from multiple Solana wallets and trading terminals (Axiom, Bloom, Terminal by Padre, and others) into a single, accurate calendar-based P&L view. The core problem it solves: each trading terminal charges its own platform fees (typically 0.75%–1% per trade) on top of Solana blockchain transaction fees (base ~0.000005 SOL + priority/bribe fees), which distorts the real profit/loss picture when viewed in isolation. PNL Calendar accounts for ALL fee layers — platform fees per terminal, on-chain gas fees, and priority/bribe fees — to display the true net PNL.

**Target Users:** Solana memecoin/DeFi traders who use multiple terminals and wallets to trade, and want a consolidated, accurate view of their daily/weekly/monthly profitability.

**Core Value Proposition:** One dashboard, all wallets, all terminals, real PNL — no fee distortion.

---

## 2. Technical Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Frontend** | Next.js 15 (App Router) + React 19 | SSR for SEO, App Router for layouts, React Server Components for performance |
| **Styling** | Tailwind CSS 4 + shadcn/ui | Rapid UI development, consistent design system, accessible components |
| **State Management** | TanStack Query (React Query) v5 | Server state caching, background refetching, optimistic updates |
| **Charts** | Recharts | Lightweight, composable, React-native charting |
| **Backend** | Next.js API Routes (Route Handlers) | Unified deployment, no separate server needed |
| **Database** | PostgreSQL 16 (via Supabase or Neon) | Relational integrity for financial data, JSONB for flexible metadata |
| **ORM** | Drizzle ORM | Type-safe, performant, excellent PostgreSQL support |
| **Blockchain Data** | Helius RPC + DAS API | Solana's most reliable RPC provider, enriched transaction parsing |
| **Price Data** | Jupiter Price API v2 + DexScreener API | Real-time and historical token prices on Solana |
| **Authentication** | NextAuth.js v5 (Auth.js) with wallet adapter | Web3 wallet-based sign-in (Phantom, Solflare, Backpack) |
| **Validation** | Zod | Runtime type validation, schema inference |
| **Language** | TypeScript 5.5+ (strict mode) | Type safety across the entire stack |
| **Package Manager** | pnpm | Fast, disk-efficient |
| **Deployment** | Vercel | Zero-config Next.js deployment, edge functions |
| **Testing** | Vitest + Playwright | Unit/integration + E2E |

---

## 3. System Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                           CLIENT (Browser)                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐ │
│  │ Calendar  │  │Dashboard │  │  Wallet  │  │  Terminal Settings   │ │
│  │   View    │  │  View    │  │  Manager │  │   (Fee Config)       │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────────┬───────────┘ │
│       └──────────────┴─────────────┴───────────────────┘             │
│                              │                                       │
│                     TanStack Query                                   │
│                              │                                       │
└──────────────────────────────┼───────────────────────────────────────┘
                               │ HTTPS
┌──────────────────────────────┼───────────────────────────────────────┐
│                    NEXT.JS API ROUTES                                 │
│  ┌────────────┐  ┌───────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ /api/wallet│  │/api/trades│  │ /api/pnl │  │ /api/terminals   │  │
│  └─────┬──────┘  └─────┬─────┘  └────┬─────┘  └────────┬─────────┘  │
│        └────────────────┴─────────────┴─────────────────┘            │
│                              │                                       │
│  ┌───────────────────────────┼──────────────────────────────────┐    │
│  │              SERVICE LAYER (Business Logic)                   │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐  │    │
│  │  │ TradeIngestion│  │ FeeCalculator│  │   PNL Aggregator   │  │    │
│  │  │   Service     │  │   Service    │  │     Service        │  │    │
│  │  └──────┬───────┘  └──────────────┘  └────────────────────┘  │    │
│  │         │                                                     │    │
│  │  ┌──────┴───────────────────────────────────────────────┐    │    │
│  │  │              TERMINAL ADAPTERS                        │    │    │
│  │  │  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────────┐  │    │    │
│  │  │  │ Axiom  │  │ Bloom  │  │Terminal│  │  Generic   │  │    │    │
│  │  │  │Adapter │  │Adapter │  │Adapter │  │  Adapter   │  │    │    │
│  │  │  └────────┘  └────────┘  └────────┘  └────────────┘  │    │    │
│  │  └──────────────────────────────────────────────────────┘    │    │
│  └──────────────────────────────────────────────────────────────┘    │
│                              │                                       │
│  ┌───────────────────────────┼──────────────────────────────────┐    │
│  │                    DATA LAYER (Drizzle ORM)                   │    │
│  │                           │                                   │    │
│  │                    ┌──────┴──────┐                             │    │
│  │                    │ PostgreSQL  │                             │    │
│  │                    └─────────────┘                             │    │
│  └──────────────────────────────────────────────────────────────┘    │
│                              │                                       │
│  ┌───────────────────────────┼──────────────────────────────────┐    │
│  │              EXTERNAL DATA SOURCES                            │    │
│  │  ┌──────────┐  ┌─────────────┐  ┌────────────────────────┐   │    │
│  │  │ Helius   │  │  Jupiter    │  │    DexScreener         │   │    │
│  │  │ RPC/DAS  │  │  Price API  │  │    Price API           │   │    │
│  │  └──────────┘  └─────────────┘  └────────────────────────┘   │    │
│  └──────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User connects wallet(s)** → wallet public keys stored in DB.
2. **Trade ingestion** → Helius `getSignaturesForAddress` + `parseTransaction` fetches on-chain swap transactions for each wallet.
3. **Terminal detection** → Each transaction is analyzed to identify which trading terminal (Axiom, Bloom, Terminal by Padre) originated it, based on known program IDs and fee recipient addresses.
4. **Fee extraction** → Platform fees are extracted from transaction inner instructions (SOL transfers to terminal fee wallets). Gas fees come from the transaction's `fee` field.
5. **Price resolution** → Token prices at time of trade are fetched from Jupiter/DexScreener to compute USD-equivalent PNL.
6. **PNL computation** → Raw PNL (sell value - buy cost) minus all fees = net PNL per trade.
7. **Aggregation** → Trades are grouped by day/week/month for calendar display.

---

## 4. File & Folder Structure

```
pnl-calendar/
├── .env.local                          # Local environment variables (gitignored)
├── .env.example                        # Example env var template
├── .eslintrc.json                      # ESLint configuration
├── .gitignore                          # Git ignore rules
├── next.config.ts                      # Next.js configuration
├── package.json                        # Dependencies and scripts
├── pnpm-lock.yaml                      # Lock file
├── postcss.config.js                   # PostCSS config for Tailwind
├── tailwind.config.ts                  # Tailwind CSS configuration
├── tsconfig.json                       # TypeScript configuration
├── drizzle.config.ts                   # Drizzle ORM + Kit configuration
├── components.json                     # shadcn/ui configuration
├── vitest.config.ts                    # Vitest test configuration
├── playwright.config.ts               # Playwright E2E configuration
├── architecture.md                     # This document
│
├── public/
│   ├── favicon.ico                     # App favicon
│   └── icons/                          # Terminal logos and app icons
│       ├── axiom.svg                   # Axiom terminal logo
│       ├── bloom.svg                   # Bloom terminal logo
│       └── padre.svg                   # Terminal by Padre logo
│
├── src/
│   ├── app/                            # Next.js App Router
│   │   ├── layout.tsx                  # Root layout: providers, fonts, metadata
│   │   ├── page.tsx                    # Landing/redirect to dashboard
│   │   ├── globals.css                 # Global styles, Tailwind directives
│   │   │
│   │   ├── (auth)/                     # Auth route group (no layout nesting)
│   │   │   ├── login/
│   │   │   │   └── page.tsx            # Wallet connect login page
│   │   │   └── layout.tsx              # Auth layout (centered, minimal)
│   │   │
│   │   ├── (dashboard)/                # Dashboard route group
│   │   │   ├── layout.tsx              # Dashboard layout: sidebar, header
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx            # Main dashboard with summary stats
│   │   │   ├── calendar/
│   │   │   │   └── page.tsx            # Calendar PNL view (daily/weekly/monthly)
│   │   │   ├── trades/
│   │   │   │   └── page.tsx            # Trade history with filters
│   │   │   ├── wallets/
│   │   │   │   └── page.tsx            # Wallet management page
│   │   │   ├── terminals/
│   │   │   │   └── page.tsx            # Terminal fee configuration page
│   │   │   └── settings/
│   │   │       └── page.tsx            # User settings (display, timezone, currency)
│   │   │
│   │   └── api/                        # API Route Handlers
│   │       ├── auth/
│   │       │   └── [...nextauth]/
│   │       │       └── route.ts        # NextAuth.js catch-all route
│   │       ├── wallets/
│   │       │   ├── route.ts            # GET (list) / POST (add) wallets
│   │       │   └── [walletId]/
│   │       │       ├── route.ts        # GET / PUT / DELETE single wallet
│   │       │       └── sync/
│   │       │           └── route.ts    # POST trigger trade sync for wallet
│   │       ├── trades/
│   │       │   ├── route.ts            # GET trades with filters
│   │       │   └── [tradeId]/
│   │       │       └── route.ts        # GET single trade detail
│   │       ├── pnl/
│   │       │   ├── calendar/
│   │       │   │   └── route.ts        # GET calendar data (daily/weekly/monthly)
│   │       │   ├── summary/
│   │       │   │   └── route.ts        # GET aggregated PNL summary
│   │       │   └── breakdown/
│   │       │       └── route.ts        # GET fee breakdown analytics
│   │       ├── terminals/
│   │       │   ├── route.ts            # GET (list) / POST (add) terminal configs
│   │       │   └── [terminalId]/
│   │       │       └── route.ts        # GET / PUT / DELETE terminal config
│   │       └── prices/
│   │           └── route.ts            # GET token price (proxy to Jupiter/DexScreener)
│   │
│   ├── components/                     # React components
│   │   ├── ui/                         # shadcn/ui primitives (auto-generated)
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── select.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── table.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── toast.tsx
│   │   │   ├── toaster.tsx
│   │   │   ├── tooltip.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── popover.tsx
│   │   │   ├── calendar.tsx            # shadcn calendar primitive (date picker)
│   │   │   └── sheet.tsx
│   │   │
│   │   ├── layout/                     # Layout components
│   │   │   ├── sidebar.tsx             # Dashboard sidebar navigation
│   │   │   ├── header.tsx              # Dashboard header with wallet indicator
│   │   │   └── mobile-nav.tsx          # Mobile navigation sheet
│   │   │
│   │   ├── dashboard/                  # Dashboard-specific components
│   │   │   ├── summary-cards.tsx       # Top-level PNL summary cards
│   │   │   ├── pnl-chart.tsx           # Line chart of PNL over time
│   │   │   ├── recent-trades.tsx       # Recent trades table widget
│   │   │   ├── fee-breakdown-chart.tsx # Pie chart of fees by type/terminal
│   │   │   └── top-tokens.tsx          # Best/worst performing tokens
│   │   │
│   │   ├── calendar/                   # Calendar-specific components
│   │   │   ├── pnl-calendar.tsx        # Main calendar grid component
│   │   │   ├── calendar-day-cell.tsx   # Individual day cell with PNL color
│   │   │   ├── calendar-controls.tsx   # Month/week/day view toggle, date nav
│   │   │   └── day-detail-modal.tsx    # Modal showing trades for a specific day
│   │   │
│   │   ├── trades/                     # Trade-related components
│   │   │   ├── trade-table.tsx         # Paginated trade table
│   │   │   ├── trade-row.tsx           # Individual trade row
│   │   │   ├── trade-filters.tsx       # Filter bar (wallet, terminal, token, date)
│   │   │   └── trade-detail.tsx        # Expanded trade detail with fee breakdown
│   │   │
│   │   ├── wallets/                    # Wallet management components
│   │   │   ├── wallet-list.tsx         # List of connected wallets
│   │   │   ├── add-wallet-dialog.tsx   # Dialog to add wallet by address
│   │   │   └── wallet-card.tsx         # Individual wallet card with sync status
│   │   │
│   │   ├── terminals/                  # Terminal config components
│   │   │   ├── terminal-list.tsx       # List of configured terminals
│   │   │   ├── terminal-card.tsx       # Terminal card with fee display
│   │   │   └── terminal-fee-form.tsx   # Form to edit terminal fee settings
│   │   │
│   │   └── shared/                     # Shared/reusable components
│   │       ├── pnl-value.tsx           # PNL display with green/red coloring
│   │       ├── sol-amount.tsx          # SOL amount formatter
│   │       ├── usd-amount.tsx          # USD amount formatter
│   │       ├── token-badge.tsx         # Token icon + symbol badge
│   │       ├── wallet-address.tsx      # Truncated wallet address with copy
│   │       ├── terminal-badge.tsx      # Terminal icon + name badge
│   │       ├── loading-skeleton.tsx    # Reusable loading skeletons
│   │       ├── empty-state.tsx         # Empty state placeholder
│   │       └── error-boundary.tsx      # Error boundary component
│   │
│   ├── lib/                            # Core libraries and utilities
│   │   ├── db/
│   │   │   ├── index.ts                # Drizzle client instance (singleton)
│   │   │   ├── schema.ts              # All Drizzle table schemas (single file)
│   │   │   └── migrations/            # Generated migration files (drizzle-kit)
│   │   │
│   │   ├── services/                   # Business logic services
│   │   │   ├── wallet.service.ts       # Wallet CRUD, validation
│   │   │   ├── trade-ingestion.service.ts  # Fetch + parse on-chain trades
│   │   │   ├── fee-calculator.service.ts   # Fee computation engine
│   │   │   ├── pnl.service.ts          # PNL aggregation and calendar data
│   │   │   ├── price.service.ts        # Token price fetching and caching
│   │   │   └── terminal.service.ts     # Terminal config CRUD
│   │   │
│   │   ├── adapters/                   # Terminal-specific transaction adapters
│   │   │   ├── types.ts                # Shared adapter interface
│   │   │   ├── axiom.adapter.ts        # Axiom fee extraction logic
│   │   │   ├── bloom.adapter.ts        # Bloom fee extraction logic
│   │   │   ├── padre.adapter.ts        # Terminal by Padre fee extraction logic
│   │   │   ├── generic.adapter.ts      # Fallback adapter for unknown terminals
│   │   │   └── registry.ts            # Adapter registry (maps program IDs → adapters)
│   │   │
│   │   ├── solana/                     # Solana blockchain utilities
│   │   │   ├── helius.ts               # Helius API client wrapper
│   │   │   ├── parser.ts              # Raw transaction → ParsedSwap conversion
│   │   │   └── constants.ts            # Known program IDs, fee wallets, etc.
│   │   │
│   │   ├── auth/                       # Authentication
│   │   │   ├── config.ts               # NextAuth configuration
│   │   │   └── wallet-provider.ts      # Solana wallet sign-in provider
│   │   │
│   │   ├── hooks/                      # Custom React hooks
│   │   │   ├── use-wallets.ts          # Wallet data hook (TanStack Query)
│   │   │   ├── use-trades.ts           # Trade data hook with filters
│   │   │   ├── use-pnl.ts             # PNL data hook (calendar, summary)
│   │   │   ├── use-terminals.ts        # Terminal config hook
│   │   │   └── use-sync.ts            # Sync status + trigger hook
│   │   │
│   │   ├── utils/                      # Utility functions
│   │   │   ├── format.ts              # Number, date, address formatting
│   │   │   ├── date.ts                # Date range helpers (day/week/month boundaries)
│   │   │   ├── errors.ts              # Custom error classes
│   │   │   └── constants.ts           # App-wide constants (colors, limits, defaults)
│   │   │
│   │   └── validators/                # Zod schemas for API validation
│   │       ├── wallet.schema.ts        # Wallet request/response schemas
│   │       ├── trade.schema.ts         # Trade filter schemas
│   │       ├── pnl.schema.ts          # PNL query schemas
│   │       └── terminal.schema.ts      # Terminal config schemas
│   │
│   ├── types/                          # Shared TypeScript type definitions
│   │   └── index.ts                    # All shared types and interfaces
│   │
│   └── config/                         # App configuration
│       └── env.ts                      # Zod-validated environment variables
│
└── tests/
    ├── unit/
    │   ├── fee-calculator.test.ts      # Fee calculation unit tests
    │   ├── pnl-service.test.ts         # PNL aggregation tests
    │   ├── adapters/
    │   │   ├── axiom.test.ts           # Axiom adapter tests
    │   │   ├── bloom.test.ts           # Bloom adapter tests
    │   │   └── padre.test.ts           # Padre adapter tests
    │   └── parser.test.ts             # Transaction parser tests
    ├── integration/
    │   ├── trade-ingestion.test.ts     # Trade ingestion integration tests
    │   └── api/
    │       ├── wallets.test.ts         # Wallet API tests
    │       ├── trades.test.ts          # Trades API tests
    │       └── pnl.test.ts            # PNL API tests
    └── e2e/
        ├── dashboard.spec.ts           # Dashboard E2E tests
        └── calendar.spec.ts           # Calendar view E2E tests
```

---

## 5. Data Models

### 5.1 Database Schema (Drizzle ORM)

```typescript
// src/lib/db/schema.ts

import { pgTable, text, timestamp, numeric, integer, boolean, uuid, pgEnum, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────

export const tradeDirectionEnum = pgEnum("trade_direction", ["buy", "sell"]);
export const syncStatusEnum = pgEnum("sync_status", ["idle", "syncing", "completed", "failed"]);
export const calendarViewEnum = pgEnum("calendar_view", ["daily", "weekly", "monthly"]);

// ─── Users ────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  primaryWalletAddress: text("primary_wallet_address").notNull().unique(),  // Solana public key used for auth
  displayName: text("display_name"),                                        // Optional display name
  timezone: text("timezone").notNull().default("UTC"),                       // User's timezone for calendar
  preferredCurrency: text("preferred_currency").notNull().default("USD"),    // Display currency
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Wallets ──────────────────────────────────────────────────────

export const wallets = pgTable("wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  address: text("address").notNull(),                                       // Solana public key
  label: text("label"),                                                     // User-defined label ("Main", "Degen", etc.)
  isActive: boolean("is_active").notNull().default(true),                   // Whether to include in PNL
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),        // Last successful sync timestamp
  lastSyncedSignature: text("last_synced_signature"),                       // Last processed tx signature (pagination cursor)
  syncStatus: syncStatusEnum("sync_status").notNull().default("idle"),
  syncError: text("sync_error"),                                            // Last sync error message if failed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("wallets_user_address_idx").on(table.userId, table.address),
]);

// ─── Terminal Configurations ──────────────────────────────────────

export const terminalConfigs = pgTable("terminal_configs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug").notNull(),                                             // "axiom" | "bloom" | "padre" | custom
  displayName: text("display_name").notNull(),                              // "Axiom", "Bloom", etc.
  feePercent: numeric("fee_percent", { precision: 6, scale: 4 }).notNull(), // e.g., 1.0000 for 1%
  feeDescription: text("fee_description"),                                  // "1% base, 0.9% with referral"
  iconUrl: text("icon_url"),                                                // Path to terminal icon
  isActive: boolean("is_active").notNull().default(true),
  // Known on-chain identifiers for auto-detection
  programIds: text("program_ids").array(),                                  // Program IDs associated with this terminal
  feeRecipients: text("fee_recipients").array(),                            // Known fee wallet addresses
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("terminal_configs_user_slug_idx").on(table.userId, table.slug),
]);

// ─── Trades ───────────────────────────────────────────────────────

export const trades = pgTable("trades", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  walletId: uuid("wallet_id").notNull().references(() => wallets.id, { onDelete: "cascade" }),
  terminalConfigId: uuid("terminal_config_id").references(() => terminalConfigs.id, { onDelete: "set null" }),

  // Transaction identification
  txSignature: text("tx_signature").notNull().unique(),                     // Solana transaction signature
  blockTime: timestamp("block_time", { withTimezone: true }).notNull(),     // On-chain timestamp
  slot: integer("slot").notNull(),                                          // Solana slot number

  // Trade details
  direction: tradeDirectionEnum("direction").notNull(),                     // buy or sell
  tokenMintAddress: text("token_mint_address").notNull(),                   // Token being traded
  tokenSymbol: text("token_symbol"),                                        // Token symbol (if resolved)
  tokenDecimals: integer("token_decimals"),                                 // Token decimals

  // Amounts (stored as strings to preserve precision, represent raw decimal values)
  tokenAmount: numeric("token_amount", { precision: 30, scale: 15 }).notNull(),   // Amount of token traded
  solAmount: numeric("sol_amount", { precision: 20, scale: 9 }).notNull(),        // SOL side of the swap
  pricePerTokenSol: numeric("price_per_token_sol", { precision: 30, scale: 15 }), // Price in SOL at time of trade
  pricePerTokenUsd: numeric("price_per_token_usd", { precision: 20, scale: 10 }), // Price in USD at time of trade
  solPriceUsd: numeric("sol_price_usd", { precision: 10, scale: 4 }),              // SOL/USD price at time of trade

  // Fee breakdown
  gasFeeSOL: numeric("gas_fee_sol", { precision: 20, scale: 9 }).notNull(),       // Base transaction fee in SOL
  priorityFeeSOL: numeric("priority_fee_sol", { precision: 20, scale: 9 }).notNull().default("0"),  // Priority fee (tip)
  platformFeeSOL: numeric("platform_fee_sol", { precision: 20, scale: 9 }).notNull().default("0"),  // Terminal platform fee in SOL
  platformFeePercent: numeric("platform_fee_percent", { precision: 6, scale: 4 }), // Effective platform fee %

  // USD equivalents of fees (computed at time of trade using solPriceUsd)
  gasFeeUsd: numeric("gas_fee_usd", { precision: 10, scale: 4 }),
  priorityFeeUsd: numeric("priority_fee_usd", { precision: 10, scale: 4 }),
  platformFeeUsd: numeric("platform_fee_usd", { precision: 10, scale: 4 }),
  totalFeesUsd: numeric("total_fees_usd", { precision: 10, scale: 4 }),

  // Raw transaction metadata (for debugging / re-processing)
  rawTransaction: jsonb("raw_transaction"),                                 // Full parsed transaction object

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("trades_user_block_time_idx").on(table.userId, table.blockTime),
  index("trades_wallet_id_idx").on(table.walletId),
  index("trades_token_mint_idx").on(table.tokenMintAddress),
  index("trades_block_time_idx").on(table.blockTime),
]);

// ─── Token Positions (aggregated per token per wallet) ────────────

export const tokenPositions = pgTable("token_positions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  walletId: uuid("wallet_id").notNull().references(() => wallets.id, { onDelete: "cascade" }),
  tokenMintAddress: text("token_mint_address").notNull(),
  tokenSymbol: text("token_symbol"),

  // Position tracking
  totalBought: numeric("total_bought", { precision: 30, scale: 15 }).notNull().default("0"),
  totalSold: numeric("total_sold", { precision: 30, scale: 15 }).notNull().default("0"),
  totalBuyCostSol: numeric("total_buy_cost_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  totalSellRevenueSol: numeric("total_sell_revenue_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  totalFeesSol: numeric("total_fees_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  totalFeesUsd: numeric("total_fees_usd", { precision: 10, scale: 4 }).notNull().default("0"),
  realizedPnlSol: numeric("realized_pnl_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  realizedPnlUsd: numeric("realized_pnl_usd", { precision: 10, scale: 4 }).notNull().default("0"),
  remainingTokens: numeric("remaining_tokens", { precision: 30, scale: 15 }).notNull().default("0"),
  avgBuyPriceSol: numeric("avg_buy_price_sol", { precision: 30, scale: 15 }),

  lastTradeAt: timestamp("last_trade_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("token_positions_wallet_mint_idx").on(table.walletId, table.tokenMintAddress),
  index("token_positions_user_idx").on(table.userId),
]);

// ─── Daily PNL Cache ──────────────────────────────────────────────

export const dailyPnl = pgTable("daily_pnl", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: timestamp("date", { mode: "date", withTimezone: true }).notNull(),  // Date (day boundary in user's timezone)
  walletId: uuid("wallet_id").references(() => wallets.id, { onDelete: "cascade" }),  // null = all wallets combined

  tradeCount: integer("trade_count").notNull().default(0),
  winCount: integer("win_count").notNull().default(0),                       // Trades with positive PNL
  lossCount: integer("loss_count").notNull().default(0),                     // Trades with negative PNL

  grossPnlSol: numeric("gross_pnl_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  totalGasFeesSol: numeric("total_gas_fees_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  totalPriorityFeesSol: numeric("total_priority_fees_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  totalPlatformFeesSol: numeric("total_platform_fees_sol", { precision: 20, scale: 9 }).notNull().default("0"),
  netPnlSol: numeric("net_pnl_sol", { precision: 20, scale: 9 }).notNull().default("0"),

  // USD equivalents
  grossPnlUsd: numeric("gross_pnl_usd", { precision: 12, scale: 4 }).notNull().default("0"),
  totalFeesUsd: numeric("total_fees_usd", { precision: 10, scale: 4 }).notNull().default("0"),
  netPnlUsd: numeric("net_pnl_usd", { precision: 12, scale: 4 }).notNull().default("0"),

  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("daily_pnl_user_date_wallet_idx").on(table.userId, table.date, table.walletId),
  index("daily_pnl_user_date_idx").on(table.userId, table.date),
]);

// ─── Price Cache ──────────────────────────────────────────────────

export const priceCache = pgTable("price_cache", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenMintAddress: text("token_mint_address").notNull(),
  priceUsd: numeric("price_usd", { precision: 20, scale: 10 }).notNull(),
  priceSol: numeric("price_sol", { precision: 30, scale: 15 }).notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("price_cache_mint_fetched_idx").on(table.tokenMintAddress, table.fetchedAt),
]);

// ─── Relations ────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
  wallets: many(wallets),
  terminalConfigs: many(terminalConfigs),
  trades: many(trades),
  tokenPositions: many(tokenPositions),
  dailyPnl: many(dailyPnl),
}));

export const walletsRelations = relations(wallets, ({ one, many }) => ({
  user: one(users, { fields: [wallets.userId], references: [users.id] }),
  trades: many(trades),
  tokenPositions: many(tokenPositions),
  dailyPnl: many(dailyPnl),
}));

export const terminalConfigsRelations = relations(terminalConfigs, ({ one, many }) => ({
  user: one(users, { fields: [terminalConfigs.userId], references: [users.id] }),
  trades: many(trades),
}));

export const tradesRelations = relations(trades, ({ one }) => ({
  user: one(users, { fields: [trades.userId], references: [users.id] }),
  wallet: one(wallets, { fields: [trades.walletId], references: [wallets.id] }),
  terminalConfig: one(terminalConfigs, { fields: [trades.terminalConfigId], references: [terminalConfigs.id] }),
}));

export const tokenPositionsRelations = relations(tokenPositions, ({ one }) => ({
  user: one(users, { fields: [tokenPositions.userId], references: [users.id] }),
  wallet: one(wallets, { fields: [tokenPositions.walletId], references: [wallets.id] }),
}));

export const dailyPnlRelations = relations(dailyPnl, ({ one }) => ({
  user: one(users, { fields: [dailyPnl.userId], references: [users.id] }),
  wallet: one(wallets, { fields: [dailyPnl.walletId], references: [wallets.id] }),
}));
```

### 5.2 TypeScript Interfaces

```typescript
// src/types/index.ts

// ─── Terminal Detection ───────────────────────────────────────────

export interface TerminalIdentifier {
  slug: string;                        // "axiom" | "bloom" | "padre" | "unknown"
  displayName: string;
  programIds: string[];                // On-chain program IDs
  feeRecipients: string[];            // Known fee recipient wallet addresses
}

// ─── Parsed Swap (from on-chain data) ─────────────────────────────

export interface ParsedSwap {
  txSignature: string;
  blockTime: number;                   // Unix timestamp
  slot: number;
  signer: string;                      // Wallet that signed the tx
  direction: "buy" | "sell";           // Determined by SOL flow direction
  tokenMintAddress: string;
  tokenSymbol: string | null;
  tokenDecimals: number;
  tokenAmount: string;                 // Decimal string
  solAmount: string;                   // Decimal string

  // Fees extracted from transaction
  gasFeeSOL: string;                   // Transaction base fee
  priorityFeeSOL: string;             // Compute unit price fee
  platformFeeSOL: string;             // Platform fee (extracted from inner instructions)
  detectedTerminal: string | null;     // Terminal slug if detected
}

// ─── Fee Calculation ──────────────────────────────────────────────

export interface FeeBreakdown {
  gasFeeSOL: string;
  gasFeeUSD: string;
  priorityFeeSOL: string;
  priorityFeeUSD: string;
  platformFeeSOL: string;
  platformFeeUSD: string;
  platformFeePercent: string;
  totalFeeSOL: string;
  totalFeeUSD: string;
}

export interface TerminalFeeConfig {
  slug: string;
  displayName: string;
  feePercent: number;                  // Percentage (e.g., 1.0 = 1%)
  programIds: string[];
  feeRecipients: string[];
}

// ─── Trade (API response) ─────────────────────────────────────────

export interface Trade {
  id: string;
  walletId: string;
  walletLabel: string | null;
  walletAddress: string;
  terminalSlug: string | null;
  terminalName: string | null;
  txSignature: string;
  blockTime: string;                   // ISO 8601
  direction: "buy" | "sell";
  tokenMintAddress: string;
  tokenSymbol: string | null;
  tokenAmount: string;
  solAmount: string;
  pricePerTokenSol: string | null;
  pricePerTokenUsd: string | null;
  solPriceUsd: string | null;
  fees: FeeBreakdown;
}

// ─── PNL Calendar ─────────────────────────────────────────────────

export interface CalendarDay {
  date: string;                        // YYYY-MM-DD
  tradeCount: number;
  winCount: number;
  lossCount: number;
  grossPnlSol: string;
  grossPnlUsd: string;
  totalFeesSol: string;
  totalFeesUsd: string;
  netPnlSol: string;
  netPnlUsd: string;
  feeBreakdown: {
    gasSol: string;
    gasUsd: string;
    prioritySol: string;
    priorityUsd: string;
    platformSol: string;
    platformUsd: string;
  };
}

export interface CalendarResponse {
  period: "daily" | "weekly" | "monthly";
  startDate: string;                   // ISO 8601
  endDate: string;                     // ISO 8601
  days: CalendarDay[];
  summary: PnlSummary;
}

export interface PnlSummary {
  totalTrades: number;
  winRate: number;                     // 0-1
  grossPnlSol: string;
  grossPnlUsd: string;
  totalFeesSol: string;
  totalFeesUsd: string;
  netPnlSol: string;
  netPnlUsd: string;
  feeBreakdownByTerminal: TerminalFeeBreakdownItem[];
  feeBreakdownByType: {
    gasSol: string;
    gasUsd: string;
    prioritySol: string;
    priorityUsd: string;
    platformSol: string;
    platformUsd: string;
  };
  bestDay: { date: string; netPnlUsd: string } | null;
  worstDay: { date: string; netPnlUsd: string } | null;
}

export interface TerminalFeeBreakdownItem {
  terminalSlug: string;
  terminalName: string;
  tradeCount: number;
  totalPlatformFeeSol: string;
  totalPlatformFeeUsd: string;
}

// ─── Wallet (API) ─────────────────────────────────────────────────

export interface Wallet {
  id: string;
  address: string;
  label: string | null;
  isActive: boolean;
  syncStatus: "idle" | "syncing" | "completed" | "failed";
  syncError: string | null;
  lastSyncedAt: string | null;         // ISO 8601
  tradeCount: number;
  totalPnlSol: string;
  totalPnlUsd: string;
}

// ─── Terminal Config (API) ────────────────────────────────────────

export interface TerminalConfig {
  id: string;
  slug: string;
  displayName: string;
  feePercent: number;
  feeDescription: string | null;
  iconUrl: string | null;
  isActive: boolean;
  tradeCount: number;                  // How many trades detected for this terminal
  totalFeesCollected: string;          // Total platform fees in SOL
}

// ─── Token Position (API) ─────────────────────────────────────────

export interface TokenPosition {
  tokenMintAddress: string;
  tokenSymbol: string | null;
  walletId: string;
  walletLabel: string | null;
  totalBought: string;
  totalSold: string;
  totalBuyCostSol: string;
  totalSellRevenueSol: string;
  totalFeesSol: string;
  totalFeesUsd: string;
  realizedPnlSol: string;
  realizedPnlUsd: string;
  remainingTokens: string;
  avgBuyPriceSol: string | null;
  lastTradeAt: string | null;
}

// ─── API Request/Response Wrappers ────────────────────────────────

export interface ApiResponse<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

---

## 6. API Endpoints

### 6.1 Authentication

| Method | Path | Description | Auth |
|---|---|---|---|
| `POST` | `/api/auth/[...nextauth]` | NextAuth.js handler (wallet sign-in via SIWS) | No |

NextAuth.js handles wallet-based authentication using Sign-In With Solana (SIWS). The user signs a message with their wallet to prove ownership. On first sign-in, a `users` record is created with their primary wallet address, and a default `wallets` entry is added.

### 6.2 Wallets

| Method | Path | Description | Auth | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/wallets` | List all wallets for authenticated user | Yes | — | `ApiResponse<Wallet[]>` |
| `POST` | `/api/wallets` | Add a new wallet address | Yes | `{ address: string, label?: string }` | `ApiResponse<Wallet>` |
| `GET` | `/api/wallets/:walletId` | Get single wallet details | Yes | — | `ApiResponse<Wallet>` |
| `PUT` | `/api/wallets/:walletId` | Update wallet (label, isActive) | Yes | `{ label?: string, isActive?: boolean }` | `ApiResponse<Wallet>` |
| `DELETE` | `/api/wallets/:walletId` | Remove a wallet and all its trades | Yes | — | `ApiResponse<{ deleted: true }>` |
| `POST` | `/api/wallets/:walletId/sync` | Trigger trade sync for wallet | Yes | `{ fullResync?: boolean }` | `ApiResponse<{ status: "syncing" }>` |

**Wallet validation rules:**
- `address` must be a valid Solana public key (base58, 32-44 chars).
- Maximum 10 wallets per user.
- Duplicate address for same user is rejected (409 Conflict).
- DELETE cascades to all trades and positions for that wallet.

### 6.3 Trades

| Method | Path | Description | Auth | Query Parameters | Response |
|---|---|---|---|---|---|
| `GET` | `/api/trades` | List trades with filters | Yes | `page`, `limit`, `walletId`, `terminalSlug`, `tokenMint`, `direction`, `startDate`, `endDate`, `sortBy`, `sortOrder` | `PaginatedResponse<Trade>` |
| `GET` | `/api/trades/:tradeId` | Get single trade with full detail | Yes | — | `ApiResponse<Trade>` |

**Query parameter details:**
- `page`: integer, default 1, min 1
- `limit`: integer, default 50, min 1, max 200
- `walletId`: UUID, filter by specific wallet
- `terminalSlug`: string, filter by terminal (e.g., "axiom")
- `tokenMint`: string, filter by token mint address
- `direction`: "buy" | "sell"
- `startDate`: ISO 8601 date string
- `endDate`: ISO 8601 date string
- `sortBy`: "blockTime" | "solAmount" | "totalFeesUsd" (default: "blockTime")
- `sortOrder`: "asc" | "desc" (default: "desc")

### 6.4 PNL

| Method | Path | Description | Auth | Query Parameters | Response |
|---|---|---|---|---|---|
| `GET` | `/api/pnl/calendar` | Get PNL calendar data | Yes | `month` (YYYY-MM), `walletId?`, `terminalSlug?` | `ApiResponse<CalendarResponse>` |
| `GET` | `/api/pnl/summary` | Get aggregated PNL summary | Yes | `startDate`, `endDate`, `walletId?`, `terminalSlug?` | `ApiResponse<PnlSummary>` |
| `GET` | `/api/pnl/breakdown` | Get fee breakdown by terminal | Yes | `startDate`, `endDate`, `walletId?` | `ApiResponse<TerminalFeeBreakdownItem[]>` |

**Calendar endpoint details:**
- `month`: Required. Format YYYY-MM. Returns all days in that month.
- Response includes every day in the month (including days with zero trades, which have zeroed fields).
- Dates are computed in the user's configured timezone.

### 6.5 Terminal Configurations

| Method | Path | Description | Auth | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/terminals` | List terminal configurations | Yes | — | `ApiResponse<TerminalConfig[]>` |
| `POST` | `/api/terminals` | Add custom terminal config | Yes | `{ slug, displayName, feePercent, programIds?, feeRecipients? }` | `ApiResponse<TerminalConfig>` |
| `GET` | `/api/terminals/:terminalId` | Get terminal config details | Yes | — | `ApiResponse<TerminalConfig>` |
| `PUT` | `/api/terminals/:terminalId` | Update terminal config | Yes | `{ displayName?, feePercent?, feeDescription?, isActive?, programIds?, feeRecipients? }` | `ApiResponse<TerminalConfig>` |
| `DELETE` | `/api/terminals/:terminalId` | Delete terminal config | Yes | — | `ApiResponse<{ deleted: true }>` |

**Default terminal configs** are seeded on user creation:

| Slug | Display Name | Default Fee % | Notes |
|---|---|---|---|
| `axiom` | Axiom | 1.0 | Tiered cashback can reduce to 0.75% |
| `bloom` | Bloom | 1.0 | 0.9% with referral |
| `padre` | Terminal by Padre | 1.0 | Cashback available with $PADRE token |
| `unknown` | Unknown / Direct | 0.0 | Direct DEX interaction, no platform fee |

### 6.6 Prices

| Method | Path | Description | Auth | Query Parameters | Response |
|---|---|---|---|---|---|
| `GET` | `/api/prices` | Get current token price | Yes | `mint` (token mint address) | `ApiResponse<{ priceUsd: string, priceSol: string }>` |

---

## 7. Business Logic

### 7.1 Fee Calculation Engine

```typescript
// src/lib/services/fee-calculator.service.ts

/**
 * The fee calculator is responsible for computing the complete fee breakdown
 * for each trade. It combines three fee sources:
 *
 * 1. Gas Fee (base transaction fee): Always present. Extracted from the
 *    transaction's `fee` field. Typically ~0.000005 SOL but varies.
 *
 * 2. Priority Fee (compute unit tip): Optional. Extracted from the
 *    `SetComputeUnitPrice` instruction if present. Users pay this for
 *    faster transaction inclusion.
 *
 * 3. Platform Fee (terminal fee): Variable per terminal. Detected by
 *    analyzing SOL transfers in the transaction's inner instructions
 *    to known fee recipient addresses.
 *
 * Fee calculation formula per trade:
 *
 *   totalFeeSol = gasFeeSOL + priorityFeeSOL + platformFeeSOL
 *   totalFeeUsd = totalFeeSol × solPriceUsd
 *
 * Net PNL formula per trade (for a sell):
 *
 *   grossPnl = sellRevenueSol - avgBuyCostSol
 *   netPnl = grossPnl - totalFeeSol (on sell) - totalFeeSol (on original buy, amortized)
 *
 * For position-level PNL:
 *
 *   realizedPnl = totalSellRevenueSol - (totalBuyCostSol × soldRatio) - totalFeesSol
 *   where soldRatio = totalSold / totalBought
 */

interface FeeCalculationInput {
  gasFeeSOL: string;           // From transaction.meta.fee (in lamports, converted to SOL)
  priorityFeeSOL: string;     // From ComputeBudget SetComputeUnitPrice instruction
  solTransfersToFeeRecipients: Array<{
    recipient: string;
    amountSOL: string;
  }>;
  terminalFeeConfig: TerminalFeeConfig | null;
  solPriceUsd: string;
  tradeVolumeSol: string;     // SOL value of the trade (for % calculation)
}

interface FeeCalculationResult {
  gasFeeSOL: string;
  gasFeeUSD: string;
  priorityFeeSOL: string;
  priorityFeeUSD: string;
  platformFeeSOL: string;
  platformFeeUSD: string;
  platformFeePercent: string;  // Actual % charged (may differ from config)
  totalFeeSOL: string;
  totalFeeUSD: string;
}

/**
 * Calculate fees for a single trade.
 *
 * Platform fee detection strategy:
 * 1. If on-chain fee transfer detected to known fee recipient → use actual on-chain amount.
 * 2. If terminal detected but no on-chain fee found → apply configured feePercent as estimate.
 * 3. If no terminal detected → platformFee = 0.
 *
 * Priority: On-chain data > configured estimates > zero.
 */
function calculateFees(input: FeeCalculationInput): FeeCalculationResult {
  // 1. Gas fee: direct from transaction
  const gasFeeSol = new Decimal(input.gasFeeSOL);
  const gasFeeUsd = gasFeeSol.mul(input.solPriceUsd);

  // 2. Priority fee: direct from transaction
  const priorityFeeSol = new Decimal(input.priorityFeeSOL);
  const priorityFeeUsd = priorityFeeSol.mul(input.solPriceUsd);

  // 3. Platform fee: detect from on-chain transfers, fall back to config
  let platformFeeSol = new Decimal(0);
  let platformFeePercent = new Decimal(0);

  if (input.terminalFeeConfig && input.solTransfersToFeeRecipients.length > 0) {
    // Sum all SOL transfers to known fee recipients
    for (const transfer of input.solTransfersToFeeRecipients) {
      if (input.terminalFeeConfig.feeRecipients.includes(transfer.recipient)) {
        platformFeeSol = platformFeeSol.add(transfer.amountSOL);
      }
    }
    // Calculate effective percentage
    if (!new Decimal(input.tradeVolumeSol).isZero()) {
      platformFeePercent = platformFeeSol.div(input.tradeVolumeSol).mul(100);
    }
  } else if (input.terminalFeeConfig && input.solTransfersToFeeRecipients.length === 0) {
    // Fallback: apply configured fee percent
    platformFeePercent = new Decimal(input.terminalFeeConfig.feePercent);
    platformFeeSol = new Decimal(input.tradeVolumeSol).mul(platformFeePercent).div(100);
  }

  const platformFeeUsd = platformFeeSol.mul(input.solPriceUsd);
  const totalFeeSol = gasFeeSol.add(priorityFeeSol).add(platformFeeSol);
  const totalFeeUsd = totalFeeSol.mul(input.solPriceUsd);

  return {
    gasFeeSOL: gasFeeSol.toFixed(9),
    gasFeeUSD: gasFeeUsd.toFixed(4),
    priorityFeeSOL: priorityFeeSol.toFixed(9),
    priorityFeeUSD: priorityFeeUsd.toFixed(4),
    platformFeeSOL: platformFeeSol.toFixed(9),
    platformFeeUSD: platformFeeUsd.toFixed(4),
    platformFeePercent: platformFeePercent.toFixed(4),
    totalFeeSOL: totalFeeSol.toFixed(9),
    totalFeeUSD: totalFeeUsd.toFixed(4),
  };
}
```

### 7.2 PNL Aggregation Logic

```typescript
/**
 * PNL is computed using FIFO (First In, First Out) cost basis.
 *
 * For each token position per wallet:
 *
 * ON BUY:
 *   - Add tokens to position
 *   - Track cost basis: costBasis += (solAmount + totalFees)
 *   - Update average buy price: avgPrice = totalCostBasis / totalTokens
 *
 * ON SELL:
 *   - Calculate proportional cost: soldCostBasis = avgBuyPrice × tokensSold
 *   - Calculate gross PNL: grossPnl = sellRevenueSol - soldCostBasis
 *   - Subtract sell-side fees: netPnl = grossPnl - totalFees (on this sell tx)
 *   - Update remaining position
 *
 * DAILY AGGREGATION:
 *   - Sum all trade net PNLs for the day
 *   - Separate fee totals by type (gas, priority, platform) and by terminal
 *   - Cache in daily_pnl table for fast calendar rendering
 *
 * CALENDAR RENDERING:
 *   - For a given month, return all 28-31 days with their cached PNL data
 *   - Color coding: green for positive net PNL, red for negative, grey for no trades
 */
```

### 7.3 Trade Ingestion Pipeline

```typescript
/**
 * Trade ingestion is the process of fetching on-chain transaction data
 * for a wallet and converting it into structured trade records.
 *
 * PIPELINE STEPS:
 *
 * 1. FETCH SIGNATURES
 *    - Use Helius `getSignaturesForAddress(walletAddress, { until: lastSyncedSignature })`
 *    - Paginate through all new signatures since last sync
 *    - Process in chronological order (oldest first)
 *
 * 2. FETCH PARSED TRANSACTIONS
 *    - Batch fetch via Helius `getTransaction(signature)` with `maxSupportedTransactionVersion: 0`
 *    - Use Helius Enhanced Transactions API when available for pre-parsed swap data
 *
 * 3. FILTER FOR SWAPS
 *    - Identify swap transactions by looking for:
 *      a. Token balance changes (pre/post token balances differing)
 *      b. Interactions with known DEX programs (Jupiter, Raydium, Orca, Pump.fun)
 *      c. Helius enhanced type === "SWAP"
 *    - Skip non-swap transactions (transfers, NFT mints, staking, etc.)
 *
 * 4. PARSE SWAP DETAILS
 *    - Determine direction: if wallet's SOL balance decreased and token balance increased → BUY
 *    - Extract token mint, amount, SOL amount from balance changes
 *    - Extract gas fee from transaction.meta.fee
 *    - Extract priority fee from ComputeBudget instructions
 *
 * 5. DETECT TERMINAL
 *    - Check transaction's program IDs against known terminal program IDs
 *    - Check inner instruction SOL transfers against known fee recipient addresses
 *    - Match to terminal adapter via registry
 *
 * 6. EXTRACT PLATFORM FEE
 *    - Use matched terminal adapter to extract platform fee from transaction
 *    - Each adapter knows its terminal's specific fee structure
 *
 * 7. RESOLVE PRICES
 *    - Fetch SOL/USD price at block_time from price service
 *    - Fetch token/SOL price at block_time (if available)
 *    - Cache prices to avoid redundant API calls
 *
 * 8. COMPUTE FEES
 *    - Run through FeeCalculator service
 *
 * 9. PERSIST
 *    - Insert trade record
 *    - Update token_positions (running totals)
 *    - Invalidate/update daily_pnl cache for affected dates
 *    - Update wallet's lastSyncedSignature and lastSyncedAt
 *
 * RATE LIMITING:
 *    - Helius free tier: 50 req/s (RPC), 1 req/s (DAS)
 *    - Helius developer tier: 100 req/s
 *    - Batch requests in groups of 50 transactions
 *    - Exponential backoff on 429 errors
 *
 * INCREMENTAL SYNC:
 *    - Store lastSyncedSignature per wallet
 *    - On subsequent syncs, only fetch signatures newer than cursor
 *    - Full resync option: clear lastSyncedSignature, re-fetch all
 */
```

---

## 8. Data Ingestion Strategy Per Terminal

### 8.1 Adapter Interface

```typescript
// src/lib/adapters/types.ts

import { ParsedTransactionWithMeta } from "@solana/web3.js";

export interface TerminalAdapter {
  /** Unique slug identifier */
  slug: string;

  /** Human-readable name */
  displayName: string;

  /** Default fee percentage (can be overridden by user config) */
  defaultFeePercent: number;

  /** Known program IDs that indicate this terminal was used */
  programIds: string[];

  /** Known fee recipient wallet addresses */
  feeRecipients: string[];

  /**
   * Detect whether a parsed transaction was made through this terminal.
   * Returns true if the transaction matches this terminal's signature.
   */
  detect(tx: ParsedTransactionWithMeta): boolean;

  /**
   * Extract the platform fee from a transaction known to be from this terminal.
   * Returns the fee amount in SOL (as a decimal string).
   * Returns "0" if fee cannot be determined.
   */
  extractPlatformFee(tx: ParsedTransactionWithMeta): string;
}
```

### 8.2 Axiom Adapter

```typescript
// src/lib/adapters/axiom.adapter.ts

/**
 * Axiom is a Solana trading terminal with a web app at axiom.trade.
 *
 * Fee structure:
 * - Base fee: 1% of trade volume
 * - Tiered cashback reduces effective fee to 0.75% - 0.95%
 * - Fee is taken as a SOL transfer within the swap transaction
 *
 * Detection:
 * - Axiom routes through Jupiter aggregator but adds its own fee instruction
 * - Look for SOL transfers to Axiom's known fee wallets
 * - Axiom fee wallets (to be confirmed on-chain):
 *   - Primary: known Axiom fee collector addresses
 *
 * Fee extraction:
 * - Scan inner instructions for SOL transfers to fee recipients
 * - Sum all transfers to known Axiom fee addresses = platform fee
 */
export const axiomAdapter: TerminalAdapter = {
  slug: "axiom",
  displayName: "Axiom",
  defaultFeePercent: 1.0,
  // These are placeholder addresses — must be confirmed from on-chain analysis
  programIds: [],
  feeRecipients: [
    // Axiom fee collector addresses to be populated from on-chain research
    // These can also be configured per-user in terminal_configs
  ],

  detect(tx) {
    // Check if any inner instruction transfers SOL to known Axiom fee wallets
    return hasTransferToRecipients(tx, this.feeRecipients);
  },

  extractPlatformFee(tx) {
    return sumTransfersToRecipients(tx, this.feeRecipients);
  },
};
```

### 8.3 Bloom Adapter

```typescript
// src/lib/adapters/bloom.adapter.ts

/**
 * Bloom is a Telegram-based trading bot with Chrome extension.
 *
 * Fee structure:
 * - Base fee: 1% of trade volume
 * - 10% discount with referral → 0.9% effective
 * - No tiered system
 *
 * Detection:
 * - Bloom Telegram bot submits transactions on behalf of users
 * - Transactions may originate from Bloom's hot wallets
 * - Look for SOL transfers to Bloom's fee collection addresses
 *
 * Fee extraction:
 * - Same pattern as Axiom: scan for SOL transfers to known addresses
 */
export const bloomAdapter: TerminalAdapter = {
  slug: "bloom",
  displayName: "Bloom",
  defaultFeePercent: 1.0,
  programIds: [],
  feeRecipients: [
    // Bloom fee collector addresses to be populated
  ],

  detect(tx) {
    return hasTransferToRecipients(tx, this.feeRecipients);
  },

  extractPlatformFee(tx) {
    return sumTransfersToRecipients(tx, this.feeRecipients);
  },
};
```

### 8.4 Terminal by Padre Adapter

```typescript
// src/lib/adapters/padre.adapter.ts

/**
 * Terminal (formerly Padre) at padre.gg / trade.padre.gg.
 *
 * Fee structure:
 * - Base fee: ~1% (variable, check platform)
 * - Cashback via referral + $PADRE token holdings
 * - Up to 35% cashback possible
 *
 * Detection:
 * - Similar pattern: SOL transfers to Padre's fee wallets
 * - May use Padre-specific program for routing
 *
 * Fee extraction:
 * - Scan for transfers to known Padre fee addresses
 */
export const padreAdapter: TerminalAdapter = {
  slug: "padre",
  displayName: "Terminal by Padre",
  defaultFeePercent: 1.0,
  programIds: [],
  feeRecipients: [
    // Padre fee collector addresses to be populated
  ],

  detect(tx) {
    return hasTransferToRecipients(tx, this.feeRecipients);
  },

  extractPlatformFee(tx) {
    return sumTransfersToRecipients(tx, this.feeRecipients);
  },
};
```

### 8.5 Adapter Registry

```typescript
// src/lib/adapters/registry.ts

import { TerminalAdapter } from "./types";
import { axiomAdapter } from "./axiom.adapter";
import { bloomAdapter } from "./bloom.adapter";
import { padreAdapter } from "./padre.adapter";
import { genericAdapter } from "./generic.adapter";

/**
 * The registry is initialized with built-in adapters and augmented with
 * user-configured terminal configs from the database.
 *
 * Detection priority: adapters are checked in order. First match wins.
 * If no adapter matches, the generic adapter is used (0% platform fee).
 */
const builtInAdapters: TerminalAdapter[] = [
  axiomAdapter,
  bloomAdapter,
  padreAdapter,
];

export function detectTerminal(
  tx: ParsedTransactionWithMeta,
  userAdapters: TerminalAdapter[]
): TerminalAdapter {
  // Check user-configured adapters first (may have updated fee recipients)
  for (const adapter of userAdapters) {
    if (adapter.detect(tx)) return adapter;
  }
  // Fallback to built-in
  for (const adapter of builtInAdapters) {
    if (adapter.detect(tx)) return adapter;
  }
  return genericAdapter;
}
```

### 8.6 Shared Adapter Utilities

```typescript
// Shared utility functions used by all adapters

import { ParsedTransactionWithMeta } from "@solana/web3.js";
import Decimal from "decimal.js";

const LAMPORTS_PER_SOL = 1_000_000_000;

/**
 * Check if a transaction contains SOL transfers to any of the given recipients.
 */
export function hasTransferToRecipients(
  tx: ParsedTransactionWithMeta,
  recipients: string[]
): boolean {
  if (!tx.meta?.innerInstructions || recipients.length === 0) return false;
  for (const inner of tx.meta.innerInstructions) {
    for (const ix of inner.instructions) {
      if ("parsed" in ix && ix.parsed?.type === "transfer" && ix.program === "system") {
        if (recipients.includes(ix.parsed.info.destination)) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Sum all SOL transfers in a transaction to any of the given recipient addresses.
 * Returns the total in SOL (decimal string).
 */
export function sumTransfersToRecipients(
  tx: ParsedTransactionWithMeta,
  recipients: string[]
): string {
  let totalLamports = new Decimal(0);
  if (!tx.meta?.innerInstructions || recipients.length === 0) return "0";
  for (const inner of tx.meta.innerInstructions) {
    for (const ix of inner.instructions) {
      if ("parsed" in ix && ix.parsed?.type === "transfer" && ix.program === "system") {
        if (recipients.includes(ix.parsed.info.destination)) {
          totalLamports = totalLamports.add(ix.parsed.info.lamports);
        }
      }
    }
  }
  return totalLamports.div(LAMPORTS_PER_SOL).toFixed(9);
}

/**
 * Extract priority fee from ComputeBudget program instructions.
 */
export function extractPriorityFee(tx: ParsedTransactionWithMeta): string {
  // Priority fee = computeUnitPrice × computeUnitsConsumed / 1e6
  // (computeUnitPrice is in micro-lamports per compute unit)
  let computeUnitPrice = 0;
  const computeUnitsConsumed = tx.meta?.computeUnitsConsumed ?? 0;

  for (const ix of tx.transaction.message.instructions) {
    if ("programId" in ix && ix.programId.toString() === "ComputeBudget111111111111111111111111111111") {
      // Parse SetComputeUnitPrice instruction
      if ("data" in ix) {
        // Instruction discriminator 0x03 = SetComputeUnitPrice
        // followed by u64 microLamports
        const data = Buffer.from(ix.data as string, "base64");
        if (data[0] === 3 && data.length >= 9) {
          computeUnitPrice = Number(data.readBigUInt64LE(1));
        }
      }
    }
  }

  if (computeUnitPrice === 0) return "0";
  const priorityFeeLamports = (computeUnitPrice * computeUnitsConsumed) / 1_000_000;
  return new Decimal(priorityFeeLamports).div(LAMPORTS_PER_SOL).toFixed(9);
}
```

---

## 9. Solana Constants

```typescript
// src/lib/solana/constants.ts

/**
 * Known DEX program IDs for swap detection.
 */
export const DEX_PROGRAM_IDS = {
  JUPITER_V6: "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4",
  JUPITER_DCA: "DCA265Vj8a9CEuX1eb1LWRnDT7uK6q1xMipnNyatn23M",
  RAYDIUM_AMM: "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8",
  RAYDIUM_CLMM: "CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK",
  RAYDIUM_CPMM: "CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C",
  ORCA_WHIRLPOOL: "whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc",
  PUMP_FUN: "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
  PUMP_FUN_AMM: "pAMMBay6oceH9fJKBnDsXP8KLz1FERAXfRHQ9nG2gRH",
  MOONSHOT: "MoonCVVNZFSYkqNXP6bxHLPL6QQJiMagDL3qcqUQTrG",
} as const;

/**
 * Known terminal fee recipient addresses.
 * These are populated through on-chain research and can be overridden
 * per-user via terminal_configs.
 *
 * HOW TO FIND THESE:
 * 1. Make a test trade on each terminal
 * 2. Inspect the transaction on Solscan/Solana FM
 * 3. Look for SOL transfers in inner instructions that aren't DEX-related
 * 4. The destination of those transfers = fee recipient
 *
 * These addresses MUST be verified before production use.
 */
export const KNOWN_FEE_RECIPIENTS: Record<string, string[]> = {
  axiom: [
    // TO BE POPULATED: Axiom fee collector addresses
    // Example: "AxioMfeeco11ector1111111111111111111111111"
  ],
  bloom: [
    // TO BE POPULATED: Bloom fee collector addresses
  ],
  padre: [
    // TO BE POPULATED: Padre/Terminal fee collector addresses
  ],
};

export const NATIVE_SOL_MINT = "So11111111111111111111111111111111111111112";
export const LAMPORTS_PER_SOL = 1_000_000_000;
```

---

## 10. Environment Variables

```typescript
// src/config/env.ts

import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url().startsWith("postgres"),

  // NextAuth
  NEXTAUTH_URL: z.string().url().default("http://localhost:3000"),
  NEXTAUTH_SECRET: z.string().min(32),

  // Helius (Solana RPC)
  HELIUS_API_KEY: z.string().min(1),
  HELIUS_RPC_URL: z.string().url().optional(),  // Defaults to constructed URL

  // Price APIs (optional, have defaults)
  JUPITER_PRICE_API_URL: z.string().url().default("https://api.jup.ag/price/v2"),
  DEXSCREENER_API_URL: z.string().url().default("https://api.dexscreener.com/latest"),

  // App config
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  MAX_WALLETS_PER_USER: z.coerce.number().int().positive().default(10),
  SYNC_BATCH_SIZE: z.coerce.number().int().positive().default(50),
  PRICE_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),  // 5 min
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
```

`.env.example`:
```
DATABASE_URL=postgresql://user:pass@localhost:5432/pnl_calendar
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-at-least-32-characters-long
HELIUS_API_KEY=your-helius-api-key
MAX_WALLETS_PER_USER=10
SYNC_BATCH_SIZE=50
PRICE_CACHE_TTL_SECONDS=300
```

---

## 11. Dependency Map

```
Component A → depends on → Component B

env.ts → (standalone, no dependencies)
db/index.ts → env.ts
db/schema.ts → (standalone, drizzle-orm types only)
utils/errors.ts → (standalone)
utils/format.ts → (standalone)
utils/date.ts → (standalone)
utils/constants.ts → (standalone)

solana/constants.ts → (standalone)
solana/helius.ts → env.ts, solana/constants.ts
solana/parser.ts → solana/constants.ts

adapters/types.ts → (standalone)
adapters/axiom.adapter.ts → adapters/types.ts, solana/constants.ts
adapters/bloom.adapter.ts → adapters/types.ts, solana/constants.ts
adapters/padre.adapter.ts → adapters/types.ts, solana/constants.ts
adapters/generic.adapter.ts → adapters/types.ts
adapters/registry.ts → adapters/*.ts

validators/*.ts → types/index.ts

services/wallet.service.ts → db/index.ts, db/schema.ts, validators/wallet.schema.ts
services/terminal.service.ts → db/index.ts, db/schema.ts
services/price.service.ts → env.ts, db/index.ts, db/schema.ts (price_cache)
services/fee-calculator.service.ts → adapters/registry.ts, services/price.service.ts
services/trade-ingestion.service.ts → solana/helius.ts, solana/parser.ts, adapters/registry.ts,
                                       services/fee-calculator.service.ts, services/price.service.ts,
                                       db/index.ts, db/schema.ts
services/pnl.service.ts → db/index.ts, db/schema.ts, utils/date.ts

API routes → services/*.ts, validators/*.ts
hooks/*.ts → API routes (via fetch)
components/* → hooks/*.ts, types/index.ts
pages/* → components/*
```

---

## 12. Testing Strategy

### Unit Tests
- **Fee calculator**: Test all three fee source combinations (gas only, gas + priority, all three). Test fallback logic when on-chain fee not found. Test with various precision edge cases.
- **Transaction parser**: Test with real transaction fixtures (recorded from Helius). Test swap detection for each DEX program. Test non-swap filtering.
- **Terminal adapters**: Test detection logic with mock transactions. Test fee extraction accuracy. Test when fee recipients list is empty.
- **PNL aggregation**: Test FIFO cost basis with multiple buys/sells. Test partial sells. Test edge case of selling more than bought (shouldn't happen but handle gracefully).
- **Date utilities**: Test timezone-aware day boundary calculation. Test week/month grouping.

### Integration Tests
- **Trade ingestion**: Test full pipeline with mocked Helius responses. Verify correct DB state after ingestion.
- **API routes**: Test each endpoint with authenticated requests. Test query parameter validation. Test error responses.

### E2E Tests
- **Dashboard flow**: Login → see dashboard → verify summary data.
- **Calendar flow**: Navigate to calendar → select month → click day → see trades.
- **Wallet management**: Add wallet → trigger sync → verify trades appear.

---

## 13. Session Decomposition

This project should be implemented in **10 isolated sessions**:

| Session | Name | Scope | Est. Tokens | Depends On | Validation |
|---|---|---|---|---|---|
| **S01** | Project Scaffolding | Next.js init, configs, folder structure, env validation, Tailwind/shadcn setup | ~20K | — | `pnpm build` exits 0 |
| **S02** | Database & Schema | Drizzle ORM setup, all table schemas, migrations, DB connection | ~25K | S01 | `npx drizzle-kit generate` exits 0, `pnpm tsc --noEmit` exits 0 |
| **S03** | Types & Validators | All TypeScript interfaces in `types/index.ts`, all Zod schemas in `validators/`, utility functions | ~20K | S01 | `pnpm tsc --noEmit` exits 0 |
| **S04** | Solana Layer & Adapters | Helius client, transaction parser, all terminal adapters, adapter registry, Solana constants | ~30K | S03 | `pnpm tsc --noEmit` exits 0 |
| **S05** | Core Services | All service files: wallet, terminal, price, fee-calculator, trade-ingestion, pnl | ~35K | S02, S03, S04 | `pnpm tsc --noEmit` exits 0 |
| **S06** | API Routes | All Next.js route handlers, auth config (NextAuth stub) | ~30K | S05 | `pnpm build` exits 0 |
| **S07** | Shared UI Components | shadcn/ui setup, layout components, shared components (pnl-value, amounts, badges, etc.) | ~25K | S01 | `pnpm build` exits 0 |
| **S08** | Dashboard & Calendar UI | Dashboard page + components, calendar page + components, all data display | ~35K | S06, S07 | `pnpm build` exits 0 |
| **S09** | Wallet & Terminal Management UI | Wallet list/add/card pages, terminal config pages, settings page | ~25K | S06, S07 | `pnpm build` exits 0 |
| **S10** | Integration, Hooks & Polish | React Query hooks, wiring UI to API, error boundaries, loading states, final build verification | ~30K | S08, S09 | `pnpm build` exits 0 |

### Session Dependency DAG

```
S01 ────┬──── S02 ─────┐
        │               │
        ├──── S03 ──────┤
        │               │
        │     S04 ──────┤
        │               │
        │          S05 ─┤
        │               │
        ├──── S07 ──┐   S06
        │           │    │
        │      S08 ─┤────┘
        │           │
        │      S09 ─┤
        │           │
        └──── S10 ──┘
```

### Session Details

**S01 — Project Scaffolding**
- Initialize Next.js 15 with App Router, TypeScript, Tailwind, pnpm
- Configure `tsconfig.json` (strict, paths), `next.config.ts`, `postcss.config.js`, `tailwind.config.ts`
- Set up `components.json` for shadcn/ui
- Create full folder structure with placeholder `index.ts` files
- Implement `src/config/env.ts` with Zod validation
- Implement `src/lib/utils/errors.ts` (AppError, NotFoundError, ValidationError)
- Implement `src/lib/utils/format.ts` (number/date/address formatters)
- Implement `src/lib/utils/date.ts` (day/week/month boundary helpers)
- Implement `src/lib/utils/constants.ts` (colors, limits)
- Create `.env.example`
- Create root `layout.tsx` and landing `page.tsx`

**S02 — Database & Schema**
- Set up Drizzle ORM with `drizzle.config.ts`
- Implement `src/lib/db/index.ts` (Drizzle client singleton)
- Implement complete `src/lib/db/schema.ts` (all tables, enums, relations, indexes)
- Run `drizzle-kit generate` to create initial migration

**S03 — Types & Validators**
- Implement all interfaces in `src/types/index.ts`
- Implement Zod schemas in `src/lib/validators/` (wallet, trade, pnl, terminal)
- Ensure types align with DB schema from S02

**S04 — Solana Layer & Adapters**
- Implement `src/lib/solana/constants.ts` (DEX program IDs, known fee recipients)
- Implement `src/lib/solana/helius.ts` (Helius API client wrapper)
- Implement `src/lib/solana/parser.ts` (raw tx → ParsedSwap conversion)
- Implement all adapters: `axiom.adapter.ts`, `bloom.adapter.ts`, `padre.adapter.ts`, `generic.adapter.ts`
- Implement `src/lib/adapters/types.ts` and `src/lib/adapters/registry.ts`

**S05 — Core Services**
- Implement `wallet.service.ts` (CRUD, validation, sync status management)
- Implement `terminal.service.ts` (CRUD, default config seeding)
- Implement `price.service.ts` (Jupiter/DexScreener fetching, cache read/write)
- Implement `fee-calculator.service.ts` (complete fee calculation engine)
- Implement `trade-ingestion.service.ts` (full pipeline: fetch → parse → detect → compute → persist)
- Implement `pnl.service.ts` (FIFO PNL computation, daily aggregation, calendar data generation)

**S06 — API Routes**
- Implement NextAuth configuration with wallet SIWS provider
- Implement all route handlers under `src/app/api/`
- Wire routes to services with proper error handling and validation
- Add auth middleware checks on all protected routes

**S07 — Shared UI Components**
- Install and configure shadcn/ui components (button, card, dialog, table, etc.)
- Implement layout components (sidebar, header, mobile-nav)
- Implement shared components (pnl-value, sol-amount, usd-amount, token-badge, wallet-address, terminal-badge, loading-skeleton, empty-state, error-boundary)
- Create dashboard layout with sidebar navigation

**S08 — Dashboard & Calendar UI**
- Implement dashboard page with summary cards, PNL chart, recent trades, fee breakdown chart, top tokens
- Implement calendar page with PNL calendar grid, day cells with color coding, view toggle (daily/weekly/monthly), date navigation
- Implement day detail modal showing trades for a clicked day
- Implement trade history page with trade table, filters, and detail view

**S09 — Wallet & Terminal Management UI**
- Implement wallet management page (wallet list, add wallet dialog, wallet card with sync status)
- Implement terminal configuration page (terminal list, terminal card, fee editing form)
- Implement settings page (timezone, currency, display preferences)

**S10 — Integration, Hooks & Polish**
- Implement all React Query hooks (use-wallets, use-trades, use-pnl, use-terminals, use-sync)
- Wire all UI components to API via hooks
- Add error boundaries to all pages
- Add loading skeletons to all data-dependent components
- Add toast notifications for actions (wallet added, sync triggered, etc.)
- Final `pnpm build` validation and any remaining type fixes

---

## 14. Additional Implementation Notes

### Decimal Precision
All financial calculations MUST use a decimal library (e.g., `decimal.js`) rather than JavaScript floating-point arithmetic. SOL amounts use 9 decimal places (lamports). USD amounts use 4 decimal places. Token amounts vary by token (up to 15 decimal places for some tokens).

### Rate Limiting
The Helius API has rate limits. The trade ingestion service must implement:
- Request batching (up to 50 transactions per batch)
- Exponential backoff on 429 responses
- Progress tracking so partial syncs can be resumed

### Price Resolution
Historical token prices are difficult to obtain precisely. Strategy:
1. First try: Jupiter Price API (current prices only — use for recent trades).
2. Fallback: DexScreener API (has some historical data via pair lookups).
3. Last resort: Use SOL balance changes in the transaction itself to derive price.
4. For SOL/USD: Use a reliable price feed (CoinGecko, or Pyth on-chain data).

### Timezone Handling
Daily PNL aggregation is timezone-dependent. A trade at 11 PM EST on Jan 1 is Jan 2 in UTC. The user's configured timezone determines day boundaries. All `blockTime` values are stored in UTC; conversion happens at query time in the PNL service.
