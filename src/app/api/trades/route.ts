import { NextRequest, NextResponse } from "next/server";
import { eq, and, gte, lte, desc, asc, count, sql } from "drizzle-orm";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { trades, wallets, terminalConfigs } from "@/lib/db/schema";
import { tradeQuerySchema } from "@/lib/validators/trade.schema";
import type { Trade, PaginatedResponse } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = tradeQuerySchema.parse(searchParams);

    const conditions = [eq(trades.userId, userId)];

    if (query.walletId) {
      conditions.push(eq(trades.walletId, query.walletId));
    }
    if (query.tokenMint) {
      conditions.push(eq(trades.tokenMintAddress, query.tokenMint));
    }
    if (query.direction) {
      conditions.push(eq(trades.direction, query.direction));
    }
    if (query.startDate) {
      conditions.push(gte(trades.blockTime, new Date(query.startDate)));
    }
    if (query.endDate) {
      conditions.push(lte(trades.blockTime, new Date(query.endDate)));
    }
    if (query.terminalSlug) {
      const [config] = await db
        .select({ id: terminalConfigs.id })
        .from(terminalConfigs)
        .where(
          and(
            eq(terminalConfigs.userId, userId),
            eq(terminalConfigs.slug, query.terminalSlug)
          )
        );
      if (config) {
        conditions.push(eq(trades.terminalConfigId, config.id));
      }
    }

    const where = and(...conditions);

    const [totalResult] = await db
      .select({ value: count() })
      .from(trades)
      .where(where);
    const total = totalResult.value;

    const sortColumn =
      query.sortBy === "solAmount"
        ? trades.solAmount
        : query.sortBy === "totalFeesUsd"
          ? trades.totalFeesUsd
          : trades.blockTime;
    const orderFn = query.sortOrder === "asc" ? asc : desc;

    const offset = (query.page - 1) * query.limit;

    const rows = await db
      .select({
        id: trades.id,
        walletId: trades.walletId,
        walletLabel: wallets.label,
        walletAddress: wallets.address,
        terminalConfigId: trades.terminalConfigId,
        terminalSlug: trades.terminalSlug,
        terminalName: trades.terminalDisplayName,
        terminalSlugFromConfig: terminalConfigs.slug,
        terminalNameFromConfig: terminalConfigs.displayName,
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
      .where(where)
      .orderBy(orderFn(sortColumn))
      .limit(query.limit)
      .offset(offset);

    const items: Trade[] = rows.map((r) => ({
      id: r.id,
      walletId: r.walletId,
      walletLabel: r.walletLabel,
      walletAddress: r.walletAddress ?? "",
      terminalSlug: r.terminalSlug ?? r.terminalSlugFromConfig ?? null,
      terminalName: r.terminalName ?? r.terminalNameFromConfig ?? null,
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
    }));

    const data: PaginatedResponse<Trade> = {
      items,
      total,
      page: query.page,
      limit: query.limit,
      hasMore: offset + query.limit < total,
    };

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleApiError(error);
  }
}
