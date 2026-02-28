import Decimal from "decimal.js";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { wallets, trades, terminalConfigs } from "@/lib/db/schema";
import { getEnv } from "@/config/env";
import {
  getSignaturesForAddress,
  getParsedTransactions,
} from "@/lib/solana/helius";
import { parseSwapTransaction } from "@/lib/solana/parser";
import { detectTerminal } from "@/lib/adapters/registry";
import { updateSyncStatus } from "./wallet.service";
import { getTerminalAdaptersForUser } from "./terminal.service";
import { getSolPrice, getHistoricalSolPrice } from "./price.service";
import { getTokenSymbol } from "@/lib/solana/token-metadata";
import { calculateFees } from "./fee-calculator.service";
import { recalculateDailyPnl, updateTokenPosition } from "./pnl.service";
import type { TerminalFeeConfig } from "@/types";

const RATE_LIMIT_DELAY_MS = 100;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function syncWallet(
  userId: string,
  walletId: string,
  fullResync?: boolean
): Promise<{ tradesAdded: number }> {
  const env = getEnv();
  const batchSize = env.SYNC_BATCH_SIZE;

  // Get wallet record
  const [wallet] = await db
    .select()
    .from(wallets)
    .where(and(eq(wallets.userId, userId), eq(wallets.id, walletId)));

  if (!wallet) {
    throw new Error(`Wallet ${walletId} not found`);
  }

  // Update sync status to syncing
  await updateSyncStatus(walletId, "syncing");

  let tradesAdded = 0;
  const affectedDates = new Set<string>();

  try {
    const untilSignature =
      fullResync ? undefined : (wallet.lastSyncedSignature ?? undefined);
    let lastSignature: string | undefined;

    // Get user terminal adapters for detection
    const userAdapters = await getTerminalAdaptersForUser(userId);

    // Get user's terminal configs for fee lookup
    const userTerminalConfigs = await db
      .select()
      .from(terminalConfigs)
      .where(eq(terminalConfigs.userId, userId));

    // Paginated fetch of signatures
    let hasMore = true;
    let newestSignature: string | undefined;

    while (hasMore) {
      const signatures = await getSignaturesForAddress(wallet.address, {
        before: lastSignature,
        until: untilSignature,
        limit: 1000,
      });

      if (signatures.length === 0) {
        hasMore = false;
        break;
      }

      // Track the newest signature (first in first batch)
      if (!newestSignature) {
        newestSignature = signatures[0].signature;
      }

      // Process in batches
      for (let i = 0; i < signatures.length; i += batchSize) {
        const batch = signatures.slice(i, i + batchSize);
        const sigs = batch.map((s) => s.signature);

        await delay(RATE_LIMIT_DELAY_MS);
        const parsedTxs = await getParsedTransactions(sigs);

        for (let j = 0; j < parsedTxs.length; j++) {
          const parsedTx = parsedTxs[j];
          if (!parsedTx) continue;

          // Parse the swap
          const swap = parseSwapTransaction(parsedTx, wallet.address);
          if (!swap) continue;

          // Get historical SOL price for this trade's date
          const solPriceUsd = await getHistoricalSolPrice(swap.blockTime);

          // Check for duplicate
          const existing = await db
            .select({ id: trades.id })
            .from(trades)
            .where(eq(trades.txSignature, swap.txSignature));

          if (existing.length > 0) continue;

          // Detect terminal
          const adapter = detectTerminal(parsedTx, userAdapters);

          // Find matching terminal config for this user
          const terminalConfig = userTerminalConfigs.find(
            (tc) => tc.slug === adapter.slug
          );

          // Build fee config
          const feeConfig: TerminalFeeConfig | null = terminalConfig
            ? {
                slug: terminalConfig.slug,
                displayName: terminalConfig.displayName,
                feePercent: parseFloat(terminalConfig.feePercent),
                programIds: terminalConfig.programIds ?? [],
                feeRecipients: terminalConfig.feeRecipients ?? [],
              }
            : null;

          // Calculate fees
          const fees = calculateFees({
            gasFeeSOL: swap.gasFeeSol,
            priorityFeeSOL: swap.priorityFeeSol,
            solTransfersToFeeRecipients: [], // Already extracted by adapter
            terminalFeeConfig: feeConfig,
            solPriceUsd,
            tradeVolumeSol: swap.solAmount,
          });

          // Use adapter-extracted platform fee if available
          const platformFeeSol = adapter.extractPlatformFee(parsedTx);
          const platformFeeDecimal = new Decimal(platformFeeSol);
          const finalPlatformFeeSol = platformFeeDecimal.greaterThan(0)
            ? platformFeeSol
            : fees.platformFeeSOL;
          const finalPlatformFeeUsd = platformFeeDecimal.greaterThan(0)
            ? platformFeeDecimal.times(new Decimal(solPriceUsd)).toFixed(4)
            : fees.platformFeeUSD;

          // Compute total fees
          const totalFeesUsd = new Decimal(fees.gasFeeUSD)
            .plus(new Decimal(fees.priorityFeeUSD))
            .plus(new Decimal(finalPlatformFeeUsd))
            .toFixed(4);

          // Compute price per token
          const tokenAmount = new Decimal(swap.tokenAmount);
          const solAmount = new Decimal(swap.solAmount);
          const pricePerTokenSol = tokenAmount.isZero()
            ? null
            : solAmount.div(tokenAmount).toFixed();
          const pricePerTokenUsd =
            pricePerTokenSol !== null
              ? new Decimal(pricePerTokenSol)
                  .times(new Decimal(solPriceUsd))
                  .toFixed()
              : null;

          // Resolve token symbol from on-chain metadata
          const tokenSymbol = swap.tokenSymbol ?? await getTokenSymbol(swap.tokenMintAddress);

          // Insert trade
          const [inserted] = await db
            .insert(trades)
            .values({
              userId,
              walletId,
              terminalConfigId: terminalConfig?.id ?? null,
              terminalSlug: adapter.slug !== "generic" ? adapter.slug : null,
              terminalDisplayName: adapter.slug !== "generic" ? adapter.displayName : null,
              txSignature: swap.txSignature,
              blockTime: new Date(swap.blockTime * 1000),
              slot: swap.slot,
              direction: swap.direction,
              tokenMintAddress: swap.tokenMintAddress,
              tokenSymbol,
              tokenDecimals: swap.tokenDecimals,
              tokenAmount: swap.tokenAmount,
              solAmount: swap.solAmount,
              pricePerTokenSol,
              pricePerTokenUsd,
              solPriceUsd,
              gasFeeSol: fees.gasFeeSOL,
              priorityFeeSol: fees.priorityFeeSOL,
              platformFeeSol: finalPlatformFeeSol,
              platformFeePercent: fees.platformFeePercent,
              gasFeeUsd: fees.gasFeeUSD,
              priorityFeeUsd: fees.priorityFeeUSD,
              platformFeeUsd: finalPlatformFeeUsd,
              totalFeesUsd,
              rawTransaction: null,
            })
            .onConflictDoNothing({ target: trades.txSignature })
            .returning();

          // Track affected dates for PNL recalculation (even for skipped duplicates)
          const tradeDate = new Date(swap.blockTime * 1000);
          affectedDates.add(tradeDate.toISOString().slice(0, 10));

          if (!inserted) continue;

          // Update token position
          await updateTokenPosition(userId, walletId, {
            direction: swap.direction,
            tokenMintAddress: swap.tokenMintAddress,
            tokenSymbol: swap.tokenSymbol,
            tokenAmount: swap.tokenAmount,
            solAmount: swap.solAmount,
            totalFeeSol: new Decimal(fees.gasFeeSOL)
              .plus(new Decimal(fees.priorityFeeSOL))
              .plus(new Decimal(finalPlatformFeeSol))
              .toFixed(9),
            totalFeeUsd: totalFeesUsd,
            solPriceUsd,
            blockTime: new Date(swap.blockTime * 1000),
          });

          tradesAdded++;
        }
      }

      lastSignature = signatures[signatures.length - 1].signature;

      if (signatures.length < 1000) {
        hasMore = false;
      }
    }

    // Recalculate daily PNL for affected dates
    if (affectedDates.size > 0) {
      const dates = Array.from(affectedDates).map((d) => new Date(d));
      await recalculateDailyPnl(userId, dates);
    }

    // Update sync status to completed
    await updateSyncStatus(walletId, "completed", undefined, newestSignature);

    return { tradesAdded };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown sync error";
    await updateSyncStatus(walletId, "failed", message);
    throw error;
  }
}
