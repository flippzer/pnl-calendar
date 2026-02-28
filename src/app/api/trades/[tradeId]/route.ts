import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { trades, wallets, terminalConfigs } from "@/lib/db/schema";
import { NotFoundError } from "@/lib/utils/errors";
import type { Trade } from "@/types";

type Params = { params: Promise<{ tradeId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { tradeId } = await params;

    const rows = await db
      .select({
        id: trades.id,
        walletId: trades.walletId,
        walletLabel: wallets.label,
        walletAddress: wallets.address,
        terminalSlug: terminalConfigs.slug,
        terminalName: terminalConfigs.displayName,
        txSignature: trades.txSignature,
        blockTime: trades.blockTime,
        direction: trades.direction,
        tokenMintAddress: trades.tokenMintAddress,
        tokenSymbol: trades.tokenSymbol,
        tokenAmount: trades.tokenAmount,
        solAmount: trades.solAmount,
        pricePerTokenSol: trades.pricePerTokenSol,
        pricePerTokenUsd: trades.pricePerTokenUsd,
        solPriceUsd: trades.solPriceUsd,
        gasFeeSol: trades.gasFeeSol,
        gasFeeUsd: trades.gasFeeUsd,
        priorityFeeSol: trades.priorityFeeSol,
        priorityFeeUsd: trades.priorityFeeUsd,
        platformFeeSol: trades.platformFeeSol,
        platformFeeUsd: trades.platformFeeUsd,
        platformFeePercent: trades.platformFeePercent,
        totalFeesUsd: trades.totalFeesUsd,
        createdAt: trades.createdAt,
      })
      .from(trades)
      .leftJoin(wallets, eq(trades.walletId, wallets.id))
      .leftJoin(terminalConfigs, eq(trades.terminalConfigId, terminalConfigs.id))
      .where(and(eq(trades.userId, userId), eq(trades.id, tradeId)));

    const r = rows[0];
    if (!r) throw new NotFoundError("Trade", tradeId);

    const trade: Trade = {
      id: r.id,
      walletId: r.walletId,
      walletLabel: r.walletLabel,
      walletAddress: r.walletAddress ?? "",
      terminalSlug: r.terminalSlug ?? null,
      terminalName: r.terminalName ?? null,
      txSignature: r.txSignature,
      blockTime: r.blockTime.toISOString(),
      direction: r.direction,
      tokenMintAddress: r.tokenMintAddress,
      tokenSymbol: r.tokenSymbol,
      tokenAmount: r.tokenAmount,
      solAmount: r.solAmount,
      pricePerTokenSol: r.pricePerTokenSol,
      pricePerTokenUsd: r.pricePerTokenUsd,
      solPriceUsd: r.solPriceUsd,
      fees: {
        gasFeeSOL: r.gasFeeSol,
        gasFeeUSD: r.gasFeeUsd ?? "0",
        priorityFeeSOL: r.priorityFeeSol,
        priorityFeeUSD: r.priorityFeeUsd ?? "0",
        platformFeeSOL: r.platformFeeSol,
        platformFeeUSD: r.platformFeeUsd ?? "0",
        platformFeePercent: r.platformFeePercent ?? "0",
        totalFeeSOL: (
          parseFloat(r.gasFeeSol) +
          parseFloat(r.priorityFeeSol) +
          parseFloat(r.platformFeeSol)
        ).toString(),
        totalFeeUSD: r.totalFeesUsd ?? "0",
      },
      createdAt: r.createdAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: trade });
  } catch (error) {
    return handleApiError(error);
  }
}
