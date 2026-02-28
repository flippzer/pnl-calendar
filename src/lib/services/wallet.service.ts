import { eq, and, count, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  wallets,
  trades,
  dailyPnl,
  tokenPositions,
} from "@/lib/db/schema";
import type { Wallet } from "@/types";
import {
  NotFoundError,
  ValidationError,
  ConflictError,
} from "@/lib/utils/errors";

const MAX_WALLETS = parseInt(process.env.MAX_WALLETS_PER_USER ?? "10", 10);
const BASE58_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function getWallets(userId: string): Promise<Wallet[]> {
  const rows = await db
    .select({
      id: wallets.id,
      address: wallets.address,
      label: wallets.label,
      isActive: wallets.isActive,
      syncStatus: wallets.syncStatus,
      syncError: wallets.syncError,
      lastSyncedAt: wallets.lastSyncedAt,
      tradeCount: sql<number>`cast(count(${trades.id}) as int)`,
      totalPnlSol: sql<string>`coalesce(sum(${dailyPnl.netPnlSol}), '0')`,
      totalPnlUsd: sql<string>`coalesce(sum(${dailyPnl.netPnlUsd}), '0')`,
    })
    .from(wallets)
    .leftJoin(trades, eq(trades.walletId, wallets.id))
    .leftJoin(
      dailyPnl,
      and(eq(dailyPnl.walletId, wallets.id), eq(dailyPnl.userId, wallets.userId))
    )
    .where(eq(wallets.userId, userId))
    .groupBy(wallets.id);

  return rows.map((r) => ({
    id: r.id,
    address: r.address,
    label: r.label,
    isActive: r.isActive,
    syncStatus: r.syncStatus,
    syncError: r.syncError,
    lastSyncedAt: r.lastSyncedAt?.toISOString() ?? null,
    tradeCount: r.tradeCount,
    totalPnlSol: r.totalPnlSol,
    totalPnlUsd: r.totalPnlUsd,
  }));
}

export async function getWalletById(
  userId: string,
  walletId: string
): Promise<Wallet> {
  const rows = await db
    .select({
      id: wallets.id,
      address: wallets.address,
      label: wallets.label,
      isActive: wallets.isActive,
      syncStatus: wallets.syncStatus,
      syncError: wallets.syncError,
      lastSyncedAt: wallets.lastSyncedAt,
      tradeCount: sql<number>`cast(count(${trades.id}) as int)`,
      totalPnlSol: sql<string>`coalesce(sum(${dailyPnl.netPnlSol}), '0')`,
      totalPnlUsd: sql<string>`coalesce(sum(${dailyPnl.netPnlUsd}), '0')`,
    })
    .from(wallets)
    .leftJoin(trades, eq(trades.walletId, wallets.id))
    .leftJoin(
      dailyPnl,
      and(eq(dailyPnl.walletId, wallets.id), eq(dailyPnl.userId, wallets.userId))
    )
    .where(and(eq(wallets.userId, userId), eq(wallets.id, walletId)))
    .groupBy(wallets.id);

  const row = rows[0];
  if (!row) throw new NotFoundError("Wallet", walletId);

  return {
    id: row.id,
    address: row.address,
    label: row.label,
    isActive: row.isActive,
    syncStatus: row.syncStatus,
    syncError: row.syncError,
    lastSyncedAt: row.lastSyncedAt?.toISOString() ?? null,
    tradeCount: row.tradeCount,
    totalPnlSol: row.totalPnlSol,
    totalPnlUsd: row.totalPnlUsd,
  };
}

export async function addWallet(
  userId: string,
  data: { address: string; label?: string }
): Promise<Wallet> {
  if (!BASE58_REGEX.test(data.address)) {
    throw new ValidationError("Invalid Solana wallet address");
  }

  // Check max wallets
  const [walletCount] = await db
    .select({ value: count() })
    .from(wallets)
    .where(eq(wallets.userId, userId));

  if (walletCount.value >= MAX_WALLETS) {
    throw new ValidationError(`Maximum of ${MAX_WALLETS} wallets allowed`);
  }

  // Check uniqueness
  const existing = await db
    .select({ id: wallets.id })
    .from(wallets)
    .where(and(eq(wallets.userId, userId), eq(wallets.address, data.address)));

  if (existing.length > 0) {
    throw new ConflictError("Wallet address already exists");
  }

  const [inserted] = await db
    .insert(wallets)
    .values({
      userId,
      address: data.address,
      label: data.label ?? null,
    })
    .returning();

  return {
    id: inserted.id,
    address: inserted.address,
    label: inserted.label,
    isActive: inserted.isActive,
    syncStatus: inserted.syncStatus,
    syncError: inserted.syncError,
    lastSyncedAt: inserted.lastSyncedAt?.toISOString() ?? null,
    tradeCount: 0,
    totalPnlSol: "0",
    totalPnlUsd: "0",
  };
}

export async function updateWallet(
  userId: string,
  walletId: string,
  data: { label?: string; isActive?: boolean }
): Promise<Wallet> {
  const [updated] = await db
    .update(wallets)
    .set({
      ...(data.label !== undefined && { label: data.label }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      updatedAt: new Date(),
    })
    .where(and(eq(wallets.userId, userId), eq(wallets.id, walletId)))
    .returning();

  if (!updated) throw new NotFoundError("Wallet", walletId);

  return getWalletById(userId, walletId);
}

export async function deleteWallet(
  userId: string,
  walletId: string
): Promise<void> {
  const [deleted] = await db
    .delete(wallets)
    .where(and(eq(wallets.userId, userId), eq(wallets.id, walletId)))
    .returning({ id: wallets.id });

  if (!deleted) throw new NotFoundError("Wallet", walletId);
}

export async function updateSyncStatus(
  walletId: string,
  status: "idle" | "syncing" | "completed" | "failed",
  error?: string,
  lastSignature?: string
): Promise<void> {
  await db
    .update(wallets)
    .set({
      syncStatus: status as "idle" | "syncing" | "completed" | "failed",
      syncError: error ?? null,
      ...(lastSignature && { lastSyncedSignature: lastSignature }),
      ...(status === "completed" && { lastSyncedAt: new Date() }),
      updatedAt: new Date(),
    })
    .where(eq(wallets.id, walletId));
}
