import {
  pgTable,
  text,
  timestamp,
  numeric,
  integer,
  boolean,
  uuid,
  pgEnum,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ── Enums ──────────────────────────────────────────────────────────────────────

export const tradeDirectionEnum = pgEnum("trade_direction", ["buy", "sell"]);
export const syncStatusEnum = pgEnum("sync_status", [
  "idle",
  "syncing",
  "completed",
  "failed",
]);

// ── Users ──────────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  primaryWalletAddress: text("primary_wallet_address").notNull().unique(),
  displayName: text("display_name"),
  timezone: text("timezone").notNull().default("UTC"),
  preferredCurrency: text("preferred_currency").notNull().default("USD"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  wallets: many(wallets),
  terminalConfigs: many(terminalConfigs),
  trades: many(trades),
  tokenPositions: many(tokenPositions),
  dailyPnl: many(dailyPnl),
}));

// ── Wallets ────────────────────────────────────────────────────────────────────

export const wallets = pgTable(
  "wallets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    address: text("address").notNull(),
    label: text("label"),
    isActive: boolean("is_active").notNull().default(true),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    lastSyncedSignature: text("last_synced_signature"),
    syncStatus: syncStatusEnum("sync_status").notNull().default("idle"),
    syncError: text("sync_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("wallets_user_id_address_idx").on(table.userId, table.address),
  ]
);

export const walletsRelations = relations(wallets, ({ one, many }) => ({
  user: one(users, { fields: [wallets.userId], references: [users.id] }),
  trades: many(trades),
  tokenPositions: many(tokenPositions),
  dailyPnl: many(dailyPnl),
}));

// ── Terminal Configs ───────────────────────────────────────────────────────────

export const terminalConfigs = pgTable(
  "terminal_configs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    displayName: text("display_name").notNull(),
    feePercent: numeric("fee_percent", { precision: 6, scale: 4 }).notNull(),
    feeDescription: text("fee_description"),
    iconUrl: text("icon_url"),
    isActive: boolean("is_active").notNull().default(true),
    programIds: text("program_ids").array(),
    feeRecipients: text("fee_recipients").array(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("terminal_configs_user_id_slug_idx").on(
      table.userId,
      table.slug
    ),
  ]
);

export const terminalConfigsRelations = relations(
  terminalConfigs,
  ({ one, many }) => ({
    user: one(users, {
      fields: [terminalConfigs.userId],
      references: [users.id],
    }),
    trades: many(trades),
  })
);

// ── Trades ─────────────────────────────────────────────────────────────────────

export const trades = pgTable(
  "trades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    terminalConfigId: uuid("terminal_config_id").references(
      () => terminalConfigs.id,
      { onDelete: "set null" }
    ),
    terminalSlug: text("terminal_slug"),
    terminalDisplayName: text("terminal_display_name"),
    txSignature: text("tx_signature").notNull().unique(),
    blockTime: timestamp("block_time", { withTimezone: true }).notNull(),
    slot: integer("slot").notNull(),
    direction: tradeDirectionEnum("direction").notNull(),
    tokenMintAddress: text("token_mint_address").notNull(),
    tokenSymbol: text("token_symbol"),
    tokenDecimals: integer("token_decimals"),
    tokenAmount: numeric("token_amount", {
      precision: 30,
      scale: 15,
    }).notNull(),
    solAmount: numeric("sol_amount", { precision: 20, scale: 9 }).notNull(),
    pricePerTokenSol: numeric("price_per_token_sol", {
      precision: 30,
      scale: 15,
    }),
    pricePerTokenUsd: numeric("price_per_token_usd", {
      precision: 20,
      scale: 10,
    }),
    solPriceUsd: numeric("sol_price_usd", { precision: 10, scale: 4 }),
    gasFeeSol: numeric("gas_fee_sol", { precision: 20, scale: 9 }).notNull(),
    priorityFeeSol: numeric("priority_fee_sol", { precision: 20, scale: 9 })
      .notNull()
      .default("0"),
    platformFeeSol: numeric("platform_fee_sol", { precision: 20, scale: 9 })
      .notNull()
      .default("0"),
    platformFeePercent: numeric("platform_fee_percent", {
      precision: 6,
      scale: 4,
    }),
    gasFeeUsd: numeric("gas_fee_usd", { precision: 10, scale: 4 }),
    priorityFeeUsd: numeric("priority_fee_usd", { precision: 10, scale: 4 }),
    platformFeeUsd: numeric("platform_fee_usd", { precision: 10, scale: 4 }),
    totalFeesUsd: numeric("total_fees_usd", { precision: 10, scale: 4 }),
    rawTransaction: jsonb("raw_transaction"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("trades_user_id_block_time_idx").on(table.userId, table.blockTime),
    index("trades_wallet_id_idx").on(table.walletId),
    index("trades_token_mint_address_idx").on(table.tokenMintAddress),
    index("trades_block_time_idx").on(table.blockTime),
  ]
);

export const tradesRelations = relations(trades, ({ one }) => ({
  user: one(users, { fields: [trades.userId], references: [users.id] }),
  wallet: one(wallets, {
    fields: [trades.walletId],
    references: [wallets.id],
  }),
  terminalConfig: one(terminalConfigs, {
    fields: [trades.terminalConfigId],
    references: [terminalConfigs.id],
  }),
}));

// ── Token Positions ────────────────────────────────────────────────────────────

export const tokenPositions = pgTable(
  "token_positions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    tokenMintAddress: text("token_mint_address").notNull(),
    tokenSymbol: text("token_symbol"),
    totalBought: numeric("total_bought", { precision: 30, scale: 15 })
      .notNull()
      .default("0"),
    totalSold: numeric("total_sold", { precision: 30, scale: 15 })
      .notNull()
      .default("0"),
    totalBuyCostSol: numeric("total_buy_cost_sol", { precision: 20, scale: 9 })
      .notNull()
      .default("0"),
    totalSellRevenueSol: numeric("total_sell_revenue_sol", {
      precision: 20,
      scale: 9,
    })
      .notNull()
      .default("0"),
    totalFeesSol: numeric("total_fees_sol", { precision: 20, scale: 9 })
      .notNull()
      .default("0"),
    totalFeesUsd: numeric("total_fees_usd", { precision: 10, scale: 4 })
      .notNull()
      .default("0"),
    realizedPnlSol: numeric("realized_pnl_sol", { precision: 20, scale: 9 })
      .notNull()
      .default("0"),
    realizedPnlUsd: numeric("realized_pnl_usd", { precision: 10, scale: 4 })
      .notNull()
      .default("0"),
    remainingTokens: numeric("remaining_tokens", { precision: 30, scale: 15 })
      .notNull()
      .default("0"),
    avgBuyPriceSol: numeric("avg_buy_price_sol", {
      precision: 30,
      scale: 15,
    }),
    lastTradeAt: timestamp("last_trade_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("token_positions_wallet_id_token_mint_idx").on(
      table.walletId,
      table.tokenMintAddress
    ),
    index("token_positions_user_id_idx").on(table.userId),
  ]
);

export const tokenPositionsRelations = relations(
  tokenPositions,
  ({ one }) => ({
    user: one(users, {
      fields: [tokenPositions.userId],
      references: [users.id],
    }),
    wallet: one(wallets, {
      fields: [tokenPositions.walletId],
      references: [wallets.id],
    }),
  })
);

// ── Daily PNL ──────────────────────────────────────────────────────────────────

export const dailyPnl = pgTable(
  "daily_pnl",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: timestamp("date", { withTimezone: true }).notNull(),
    walletId: uuid("wallet_id").references(() => wallets.id, {
      onDelete: "cascade",
    }),
    tradeCount: integer("trade_count").notNull().default(0),
    winCount: integer("win_count").notNull().default(0),
    lossCount: integer("loss_count").notNull().default(0),
    grossPnlSol: numeric("gross_pnl_sol", { precision: 20, scale: 9 })
      .notNull()
      .default("0"),
    totalGasFeesSol: numeric("total_gas_fees_sol", {
      precision: 20,
      scale: 9,
    })
      .notNull()
      .default("0"),
    totalPriorityFeesSol: numeric("total_priority_fees_sol", {
      precision: 20,
      scale: 9,
    })
      .notNull()
      .default("0"),
    totalPlatformFeesSol: numeric("total_platform_fees_sol", {
      precision: 20,
      scale: 9,
    })
      .notNull()
      .default("0"),
    netPnlSol: numeric("net_pnl_sol", { precision: 20, scale: 9 })
      .notNull()
      .default("0"),
    grossPnlUsd: numeric("gross_pnl_usd", { precision: 12, scale: 4 })
      .notNull()
      .default("0"),
    totalFeesUsd: numeric("total_fees_usd", { precision: 10, scale: 4 })
      .notNull()
      .default("0"),
    netPnlUsd: numeric("net_pnl_usd", { precision: 12, scale: 4 })
      .notNull()
      .default("0"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("daily_pnl_user_id_date_wallet_id_idx").on(
      table.userId,
      table.date,
      table.walletId
    ),
    index("daily_pnl_user_id_date_idx").on(table.userId, table.date),
  ]
);

export const dailyPnlRelations = relations(dailyPnl, ({ one }) => ({
  user: one(users, { fields: [dailyPnl.userId], references: [users.id] }),
  wallet: one(wallets, {
    fields: [dailyPnl.walletId],
    references: [wallets.id],
  }),
}));

// ── Price Cache ────────────────────────────────────────────────────────────────

export const priceCache = pgTable(
  "price_cache",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tokenMintAddress: text("token_mint_address").notNull(),
    priceUsd: numeric("price_usd", { precision: 20, scale: 10 }).notNull(),
    priceSol: numeric("price_sol", { precision: 30, scale: 15 }).notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("price_cache_token_mint_fetched_at_idx").on(
      table.tokenMintAddress,
      table.fetchedAt
    ),
  ]
);
