import { eq, and, gte, lte, sql, between } from "drizzle-orm";
import Decimal from "decimal.js";
import { db } from "@/lib/db";
import {
  trades,
  dailyPnl,
  tokenPositions,
  terminalConfigs,
} from "@/lib/db/schema";
import type {
  CalendarDay,
  CalendarResponse,
  PnlSummary,
  TerminalFeeBreakdownItem,
} from "@/types";
import { getDaysInMonth, toISODateString } from "@/lib/utils/date";

export async function getCalendarData(
  userId: string,
  month: string,
  filters?: { walletId?: string; terminalSlug?: string }
): Promise<CalendarResponse> {
  const [yearStr, monthStr] = month.split("-");
  const year = parseInt(yearStr, 10);
  const monthNum = parseInt(monthStr, 10);

  // Get all days in month (UTC)
  const daysInMonth = getDaysInMonth(year, monthNum, "UTC");
  const startDate = daysInMonth[0];
  const endDate = new Date(daysInMonth[daysInMonth.length - 1]);
  endDate.setUTCHours(23, 59, 59, 999);

  // Build conditions
  const conditions = [
    eq(dailyPnl.userId, userId),
    gte(dailyPnl.date, startDate),
    lte(dailyPnl.date, endDate),
  ];

  if (filters?.walletId) {
    conditions.push(eq(dailyPnl.walletId, filters.walletId));
  }

  // Query daily PNL records
  const rows = await db
    .select()
    .from(dailyPnl)
    .where(and(...conditions));

  // If filtering by terminal slug, we need to re-aggregate from trades
  let dayMap: Map<string, CalendarDay>;

  if (filters?.terminalSlug) {
    dayMap = await aggregateByTerminalSlug(
      userId,
      startDate,
      endDate,
      filters.terminalSlug,
      filters.walletId
    );
  } else {
    // Aggregate rows by date
    dayMap = new Map<string, CalendarDay>();

    for (const row of rows) {
      const dateStr = row.date.toISOString().slice(0, 10);
      const existing = dayMap.get(dateStr);

      if (existing) {
        existing.tradeCount += row.tradeCount;
        existing.winCount += row.winCount;
        existing.lossCount += row.lossCount;
        existing.grossPnlSol = new Decimal(existing.grossPnlSol)
          .plus(row.grossPnlSol)
          .toFixed(9);
        existing.grossPnlUsd = new Decimal(existing.grossPnlUsd)
          .plus(row.grossPnlUsd)
          .toFixed(4);
        existing.totalFeesSol = new Decimal(existing.totalFeesSol)
          .plus(row.totalGasFeesSol)
          .plus(row.totalPriorityFeesSol)
          .plus(row.totalPlatformFeesSol)
          .toFixed(9);
        existing.totalFeesUsd = new Decimal(existing.totalFeesUsd)
          .plus(row.totalFeesUsd)
          .toFixed(4);
        existing.netPnlSol = new Decimal(existing.netPnlSol)
          .plus(row.netPnlSol)
          .toFixed(9);
        existing.netPnlUsd = new Decimal(existing.netPnlUsd)
          .plus(row.netPnlUsd)
          .toFixed(4);
        existing.feeBreakdown.gasSol = new Decimal(existing.feeBreakdown.gasSol)
          .plus(row.totalGasFeesSol)
          .toFixed(9);
        existing.feeBreakdown.gasUsd = new Decimal(existing.feeBreakdown.gasUsd)
          .plus(new Decimal(row.totalGasFeesSol).times(0)) // Will be in totalFeesUsd aggregate
          .toFixed(4); // Simplified - use ratio approach below
        existing.feeBreakdown.prioritySol = new Decimal(
          existing.feeBreakdown.prioritySol
        )
          .plus(row.totalPriorityFeesSol)
          .toFixed(9);
        existing.feeBreakdown.platformSol = new Decimal(
          existing.feeBreakdown.platformSol
        )
          .plus(row.totalPlatformFeesSol)
          .toFixed(9);
      } else {
        const totalFeesSol = new Decimal(row.totalGasFeesSol)
          .plus(row.totalPriorityFeesSol)
          .plus(row.totalPlatformFeesSol);

        dayMap.set(dateStr, {
          date: dateStr,
          tradeCount: row.tradeCount,
          winCount: row.winCount,
          lossCount: row.lossCount,
          grossPnlSol: row.grossPnlSol,
          grossPnlUsd: row.grossPnlUsd,
          totalFeesSol: totalFeesSol.toFixed(9),
          totalFeesUsd: row.totalFeesUsd,
          netPnlSol: row.netPnlSol,
          netPnlUsd: row.netPnlUsd,
          feeBreakdown: {
            gasSol: row.totalGasFeesSol,
            gasUsd: "0",
            prioritySol: row.totalPriorityFeesSol,
            priorityUsd: "0",
            platformSol: row.totalPlatformFeesSol,
            platformUsd: "0",
          },
        });
      }
    }
  }

  // Fill in zero-value entries for days with no trades
  const days: CalendarDay[] = daysInMonth.map((d) => {
    const dateStr = toISODateString(d, "UTC");
    return (
      dayMap.get(dateStr) ?? {
        date: dateStr,
        tradeCount: 0,
        winCount: 0,
        lossCount: 0,
        grossPnlSol: "0",
        grossPnlUsd: "0",
        totalFeesSol: "0",
        totalFeesUsd: "0",
        netPnlSol: "0",
        netPnlUsd: "0",
        feeBreakdown: {
          gasSol: "0",
          gasUsd: "0",
          prioritySol: "0",
          priorityUsd: "0",
          platformSol: "0",
          platformUsd: "0",
        },
      }
    );
  });

  const summary = computeSummaryFromDays(days);

  return {
    period: "monthly",
    startDate: toISODateString(startDate, "UTC"),
    endDate: toISODateString(new Date(endDate), "UTC"),
    days,
    summary,
  };
}

async function aggregateByTerminalSlug(
  userId: string,
  startDate: Date,
  endDate: Date,
  terminalSlug: string,
  walletId?: string
): Promise<Map<string, CalendarDay>> {
  const dayMap = new Map<string, CalendarDay>();

  // Find terminal config ids matching the slug
  const configs = await db
    .select({ id: terminalConfigs.id })
    .from(terminalConfigs)
    .where(
      and(eq(terminalConfigs.userId, userId), eq(terminalConfigs.slug, terminalSlug))
    );

  if (configs.length === 0) return dayMap;

  const terminalConfigId = configs[0].id;

  const conditions = [
    eq(trades.userId, userId),
    eq(trades.terminalConfigId, terminalConfigId),
    gte(trades.blockTime, startDate),
    lte(trades.blockTime, endDate),
  ];

  if (walletId) {
    conditions.push(eq(trades.walletId, walletId));
  }

  const tradeRows = await db
    .select()
    .from(trades)
    .where(and(...conditions));

  for (const trade of tradeRows) {
    const dateStr = trade.blockTime.toISOString().slice(0, 10);
    const existing = dayMap.get(dateStr);

    const totalFeeSol = new Decimal(trade.gasFeeSol)
      .plus(trade.priorityFeeSol)
      .plus(trade.platformFeeSol);

    if (existing) {
      existing.tradeCount += 1;
      existing.feeBreakdown.gasSol = new Decimal(existing.feeBreakdown.gasSol)
        .plus(trade.gasFeeSol)
        .toFixed(9);
      existing.feeBreakdown.prioritySol = new Decimal(
        existing.feeBreakdown.prioritySol
      )
        .plus(trade.priorityFeeSol)
        .toFixed(9);
      existing.feeBreakdown.platformSol = new Decimal(
        existing.feeBreakdown.platformSol
      )
        .plus(trade.platformFeeSol)
        .toFixed(9);
      existing.totalFeesSol = new Decimal(existing.totalFeesSol)
        .plus(totalFeeSol)
        .toFixed(9);
      existing.totalFeesUsd = new Decimal(existing.totalFeesUsd)
        .plus(trade.totalFeesUsd ?? "0")
        .toFixed(4);
    } else {
      dayMap.set(dateStr, {
        date: dateStr,
        tradeCount: 1,
        winCount: 0,
        lossCount: 0,
        grossPnlSol: "0",
        grossPnlUsd: "0",
        totalFeesSol: totalFeeSol.toFixed(9),
        totalFeesUsd: trade.totalFeesUsd ?? "0",
        netPnlSol: "0",
        netPnlUsd: "0",
        feeBreakdown: {
          gasSol: trade.gasFeeSol,
          gasUsd: trade.gasFeeUsd ?? "0",
          prioritySol: trade.priorityFeeSol,
          priorityUsd: trade.priorityFeeUsd ?? "0",
          platformSol: trade.platformFeeSol,
          platformUsd: trade.platformFeeUsd ?? "0",
        },
      });
    }
  }

  return dayMap;
}

function computeSummaryFromDays(days: CalendarDay[]): PnlSummary {
  let totalTrades = 0;
  let totalWins = 0;
  let grossPnlSol = new Decimal(0);
  let grossPnlUsd = new Decimal(0);
  let totalFeesSol = new Decimal(0);
  let totalFeesUsd = new Decimal(0);
  let netPnlSol = new Decimal(0);
  let netPnlUsd = new Decimal(0);
  let gasSol = new Decimal(0);
  let gasUsd = new Decimal(0);
  let prioritySol = new Decimal(0);
  let priorityUsd = new Decimal(0);
  let platformSol = new Decimal(0);
  let platformUsd = new Decimal(0);

  let bestDay: { date: string; netPnlUsd: string } | null = null;
  let worstDay: { date: string; netPnlUsd: string } | null = null;

  for (const day of days) {
    if (day.tradeCount === 0) continue;

    totalTrades += day.tradeCount;
    totalWins += day.winCount;
    grossPnlSol = grossPnlSol.plus(day.grossPnlSol);
    grossPnlUsd = grossPnlUsd.plus(day.grossPnlUsd);
    totalFeesSol = totalFeesSol.plus(day.totalFeesSol);
    totalFeesUsd = totalFeesUsd.plus(day.totalFeesUsd);
    netPnlSol = netPnlSol.plus(day.netPnlSol);
    netPnlUsd = netPnlUsd.plus(day.netPnlUsd);
    gasSol = gasSol.plus(day.feeBreakdown.gasSol);
    gasUsd = gasUsd.plus(day.feeBreakdown.gasUsd);
    prioritySol = prioritySol.plus(day.feeBreakdown.prioritySol);
    priorityUsd = priorityUsd.plus(day.feeBreakdown.priorityUsd);
    platformSol = platformSol.plus(day.feeBreakdown.platformSol);
    platformUsd = platformUsd.plus(day.feeBreakdown.platformUsd);

    const dayNetPnl = new Decimal(day.netPnlUsd);
    if (!bestDay || dayNetPnl.greaterThan(bestDay.netPnlUsd)) {
      bestDay = { date: day.date, netPnlUsd: day.netPnlUsd };
    }
    if (!worstDay || dayNetPnl.lessThan(worstDay.netPnlUsd)) {
      worstDay = { date: day.date, netPnlUsd: day.netPnlUsd };
    }
  }

  const winRate = totalTrades > 0 ? totalWins / totalTrades : 0;

  return {
    totalTrades,
    winRate,
    grossPnlSol: grossPnlSol.toFixed(9),
    grossPnlUsd: grossPnlUsd.toFixed(4),
    totalFeesSol: totalFeesSol.toFixed(9),
    totalFeesUsd: totalFeesUsd.toFixed(4),
    netPnlSol: netPnlSol.toFixed(9),
    netPnlUsd: netPnlUsd.toFixed(4),
    feeBreakdownByTerminal: [], // Populated separately if needed
    feeBreakdownTotals: {
      gasSol: gasSol.toFixed(9),
      gasUsd: gasUsd.toFixed(4),
      prioritySol: prioritySol.toFixed(9),
      priorityUsd: priorityUsd.toFixed(4),
      platformSol: platformSol.toFixed(9),
      platformUsd: platformUsd.toFixed(4),
    },
    bestDay,
    worstDay,
  };
}

export async function getPnlSummary(
  userId: string,
  startDate: string,
  endDate: string,
  filters?: { walletId?: string; terminalSlug?: string }
): Promise<PnlSummary> {
  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setUTCHours(23, 59, 59, 999);

  const conditions = [
    eq(dailyPnl.userId, userId),
    gte(dailyPnl.date, start),
    lte(dailyPnl.date, end),
  ];

  if (filters?.walletId) {
    conditions.push(eq(dailyPnl.walletId, filters.walletId));
  }

  const rows = await db
    .select()
    .from(dailyPnl)
    .where(and(...conditions));

  // Aggregate
  let totalTrades = 0;
  let totalWins = 0;
  let grossPnlSol = new Decimal(0);
  let grossPnlUsd = new Decimal(0);
  let gasSol = new Decimal(0);
  let prioritySol = new Decimal(0);
  let platformSol = new Decimal(0);
  let totalFeesUsd = new Decimal(0);
  let netPnlSol = new Decimal(0);
  let netPnlUsd = new Decimal(0);

  let bestDay: { date: string; netPnlUsd: string } | null = null;
  let worstDay: { date: string; netPnlUsd: string } | null = null;

  // Aggregate by date for best/worst
  const dateAgg = new Map<
    string,
    { netPnlUsd: Decimal; tradeCount: number }
  >();

  for (const row of rows) {
    totalTrades += row.tradeCount;
    totalWins += row.winCount;
    grossPnlSol = grossPnlSol.plus(row.grossPnlSol);
    grossPnlUsd = grossPnlUsd.plus(row.grossPnlUsd);
    gasSol = gasSol.plus(row.totalGasFeesSol);
    prioritySol = prioritySol.plus(row.totalPriorityFeesSol);
    platformSol = platformSol.plus(row.totalPlatformFeesSol);
    totalFeesUsd = totalFeesUsd.plus(row.totalFeesUsd);
    netPnlSol = netPnlSol.plus(row.netPnlSol);
    netPnlUsd = netPnlUsd.plus(row.netPnlUsd);

    const dateStr = row.date.toISOString().slice(0, 10);
    const existing = dateAgg.get(dateStr);
    if (existing) {
      existing.netPnlUsd = existing.netPnlUsd.plus(row.netPnlUsd);
      existing.tradeCount += row.tradeCount;
    } else {
      dateAgg.set(dateStr, {
        netPnlUsd: new Decimal(row.netPnlUsd),
        tradeCount: row.tradeCount,
      });
    }
  }

  for (const [date, agg] of dateAgg) {
    if (agg.tradeCount === 0) continue;
    const pnlStr = agg.netPnlUsd.toFixed(4);
    if (!bestDay || agg.netPnlUsd.greaterThan(bestDay.netPnlUsd)) {
      bestDay = { date, netPnlUsd: pnlStr };
    }
    if (!worstDay || agg.netPnlUsd.lessThan(worstDay.netPnlUsd)) {
      worstDay = { date, netPnlUsd: pnlStr };
    }
  }

  const totalFeesSol = gasSol.plus(prioritySol).plus(platformSol);
  const winRate = totalTrades > 0 ? totalWins / totalTrades : 0;

  // Fee breakdown by terminal
  const feeBreakdown = await getFeeBreakdown(userId, startDate, endDate, filters?.walletId);

  return {
    totalTrades,
    winRate,
    grossPnlSol: grossPnlSol.toFixed(9),
    grossPnlUsd: grossPnlUsd.toFixed(4),
    totalFeesSol: totalFeesSol.toFixed(9),
    totalFeesUsd: totalFeesUsd.toFixed(4),
    netPnlSol: netPnlSol.toFixed(9),
    netPnlUsd: netPnlUsd.toFixed(4),
    feeBreakdownByTerminal: feeBreakdown,
    feeBreakdownTotals: {
      gasSol: gasSol.toFixed(9),
      gasUsd: "0", // Not stored separately in dailyPnl
      prioritySol: prioritySol.toFixed(9),
      priorityUsd: "0",
      platformSol: platformSol.toFixed(9),
      platformUsd: "0",
    },
    bestDay,
    worstDay,
  };
}

export async function getFeeBreakdown(
  userId: string,
  startDate: string,
  endDate: string,
  walletId?: string
): Promise<TerminalFeeBreakdownItem[]> {
  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setUTCHours(23, 59, 59, 999);

  const conditions = [
    eq(trades.userId, userId),
    gte(trades.blockTime, start),
    lte(trades.blockTime, end),
  ];

  if (walletId) {
    conditions.push(eq(trades.walletId, walletId));
  }

  const rows = await db
    .select({
      terminalConfigId: trades.terminalConfigId,
      tradeCount: sql<number>`cast(count(*) as int)`,
      totalPlatformFeeSol: sql<string>`coalesce(sum(${trades.platformFeeSol}), '0')`,
      totalPlatformFeeUsd: sql<string>`coalesce(sum(${trades.platformFeeUsd}), '0')`,
    })
    .from(trades)
    .where(and(...conditions))
    .groupBy(trades.terminalConfigId);

  const result: TerminalFeeBreakdownItem[] = [];

  for (const row of rows) {
    let terminalSlug = "unknown";
    let terminalName = "Unknown / Direct";

    if (row.terminalConfigId) {
      const [config] = await db
        .select({
          slug: terminalConfigs.slug,
          displayName: terminalConfigs.displayName,
        })
        .from(terminalConfigs)
        .where(eq(terminalConfigs.id, row.terminalConfigId));

      if (config) {
        terminalSlug = config.slug;
        terminalName = config.displayName;
      }
    }

    result.push({
      terminalSlug,
      terminalName,
      tradeCount: row.tradeCount,
      totalPlatformFeeSol: row.totalPlatformFeeSol,
      totalPlatformFeeUsd: row.totalPlatformFeeUsd,
    });
  }

  return result;
}

export async function recalculateDailyPnl(
  userId: string,
  dates: Date[]
): Promise<void> {
  for (const date of dates) {
    const dayStart = new Date(date);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setUTCHours(23, 59, 59, 999);

    // Get all trades for this day, grouped by wallet
    const tradeRows = await db
      .select()
      .from(trades)
      .where(
        and(
          eq(trades.userId, userId),
          gte(trades.blockTime, dayStart),
          lte(trades.blockTime, dayEnd)
        )
      );

    // Group by wallet
    const walletGroups = new Map<
      string,
      (typeof tradeRows)[number][]
    >();

    for (const trade of tradeRows) {
      const group = walletGroups.get(trade.walletId) ?? [];
      group.push(trade);
      walletGroups.set(trade.walletId, group);
    }

    // Upsert daily_pnl for each wallet
    for (const [walletId, walletTrades] of walletGroups) {
      let tradeCount = 0;
      let winCount = 0;
      let lossCount = 0;
      let grossPnlSol = new Decimal(0);
      let grossPnlUsd = new Decimal(0);
      let totalGasFees = new Decimal(0);
      let totalPriorityFees = new Decimal(0);
      let totalPlatformFees = new Decimal(0);
      let totalFeesUsd = new Decimal(0);

      for (const trade of walletTrades) {
        tradeCount++;

        // For sells, compute realized PNL contribution
        if (trade.direction === "sell") {
          const solRevenue = new Decimal(trade.solAmount);
          const fees = new Decimal(trade.gasFeeSol)
            .plus(trade.priorityFeeSol)
            .plus(trade.platformFeeSol);
          const netSol = solRevenue.minus(fees);

          if (netSol.greaterThan(0)) {
            winCount++;
          } else {
            lossCount++;
          }

          grossPnlSol = grossPnlSol.plus(solRevenue);
          grossPnlUsd = grossPnlUsd.plus(
            solRevenue.times(trade.solPriceUsd ?? "0")
          );
        } else {
          // Buys reduce PNL by cost
          grossPnlSol = grossPnlSol.minus(trade.solAmount);
          grossPnlUsd = grossPnlUsd.minus(
            new Decimal(trade.solAmount).times(trade.solPriceUsd ?? "0")
          );
        }

        totalGasFees = totalGasFees.plus(trade.gasFeeSol);
        totalPriorityFees = totalPriorityFees.plus(trade.priorityFeeSol);
        totalPlatformFees = totalPlatformFees.plus(trade.platformFeeSol);
        totalFeesUsd = totalFeesUsd.plus(trade.totalFeesUsd ?? "0");
      }

      const totalFeesSol = totalGasFees
        .plus(totalPriorityFees)
        .plus(totalPlatformFees);
      const netPnlSol = grossPnlSol.minus(totalFeesSol);
      const netPnlUsd = grossPnlUsd.minus(totalFeesUsd);

      // Upsert
      const existing = await db
        .select({ id: dailyPnl.id })
        .from(dailyPnl)
        .where(
          and(
            eq(dailyPnl.userId, userId),
            eq(dailyPnl.date, dayStart),
            eq(dailyPnl.walletId, walletId)
          )
        );

      if (existing.length > 0) {
        await db
          .update(dailyPnl)
          .set({
            tradeCount,
            winCount,
            lossCount,
            grossPnlSol: grossPnlSol.toFixed(9),
            grossPnlUsd: grossPnlUsd.toFixed(4),
            totalGasFeesSol: totalGasFees.toFixed(9),
            totalPriorityFeesSol: totalPriorityFees.toFixed(9),
            totalPlatformFeesSol: totalPlatformFees.toFixed(9),
            netPnlSol: netPnlSol.toFixed(9),
            totalFeesUsd: totalFeesUsd.toFixed(4),
            netPnlUsd: netPnlUsd.toFixed(4),
            updatedAt: new Date(),
          })
          .where(eq(dailyPnl.id, existing[0].id));
      } else {
        await db.insert(dailyPnl).values({
          userId,
          date: dayStart,
          walletId,
          tradeCount,
          winCount,
          lossCount,
          grossPnlSol: grossPnlSol.toFixed(9),
          grossPnlUsd: grossPnlUsd.toFixed(4),
          totalGasFeesSol: totalGasFees.toFixed(9),
          totalPriorityFeesSol: totalPriorityFees.toFixed(9),
          totalPlatformFeesSol: totalPlatformFees.toFixed(9),
          netPnlSol: netPnlSol.toFixed(9),
          totalFeesUsd: totalFeesUsd.toFixed(4),
          netPnlUsd: netPnlUsd.toFixed(4),
        });
      }
    }
  }
}

export async function updateTokenPosition(
  userId: string,
  walletId: string,
  trade: {
    direction: "buy" | "sell";
    tokenMintAddress: string;
    tokenSymbol: string | null;
    tokenAmount: string;
    solAmount: string;
    totalFeeSol: string;
    totalFeeUsd: string;
    solPriceUsd: string;
    blockTime: Date;
  }
): Promise<void> {
  // Get or create position
  const existing = await db
    .select()
    .from(tokenPositions)
    .where(
      and(
        eq(tokenPositions.walletId, walletId),
        eq(tokenPositions.tokenMintAddress, trade.tokenMintAddress)
      )
    );

  const tokenAmount = new Decimal(trade.tokenAmount);
  const solAmount = new Decimal(trade.solAmount);
  const feeSol = new Decimal(trade.totalFeeSol);
  const feeUsd = new Decimal(trade.totalFeeUsd);

  if (existing.length === 0) {
    // Create new position
    if (trade.direction === "buy") {
      const avgBuyPrice = tokenAmount.isZero()
        ? null
        : solAmount.div(tokenAmount).toFixed();

      await db.insert(tokenPositions).values({
        userId,
        walletId,
        tokenMintAddress: trade.tokenMintAddress,
        tokenSymbol: trade.tokenSymbol,
        totalBought: tokenAmount.toFixed(),
        totalSold: "0",
        totalBuyCostSol: solAmount.toFixed(9),
        totalSellRevenueSol: "0",
        totalFeesSol: feeSol.toFixed(9),
        totalFeesUsd: feeUsd.toFixed(4),
        realizedPnlSol: "0",
        realizedPnlUsd: "0",
        remainingTokens: tokenAmount.toFixed(),
        avgBuyPriceSol: avgBuyPrice,
        lastTradeAt: trade.blockTime,
      });
    } else {
      // Sell without prior position (edge case)
      await db.insert(tokenPositions).values({
        userId,
        walletId,
        tokenMintAddress: trade.tokenMintAddress,
        tokenSymbol: trade.tokenSymbol,
        totalBought: "0",
        totalSold: tokenAmount.toFixed(),
        totalBuyCostSol: "0",
        totalSellRevenueSol: solAmount.toFixed(9),
        totalFeesSol: feeSol.toFixed(9),
        totalFeesUsd: feeUsd.toFixed(4),
        realizedPnlSol: solAmount.minus(feeSol).toFixed(9),
        realizedPnlUsd: solAmount
          .times(trade.solPriceUsd)
          .minus(feeUsd)
          .toFixed(4),
        remainingTokens: "0",
        avgBuyPriceSol: null,
        lastTradeAt: trade.blockTime,
      });
    }
    return;
  }

  const pos = existing[0];

  if (trade.direction === "buy") {
    // FIFO: add to position, update avg buy price
    const prevBought = new Decimal(pos.totalBought);
    const prevCost = new Decimal(pos.totalBuyCostSol);
    const prevRemaining = new Decimal(pos.remainingTokens);

    const newTotalBought = prevBought.plus(tokenAmount);
    const newTotalCost = prevCost.plus(solAmount);
    const newRemaining = prevRemaining.plus(tokenAmount);
    const newAvgBuyPrice = newRemaining.isZero()
      ? null
      : newTotalCost.div(newTotalBought).toFixed();

    await db
      .update(tokenPositions)
      .set({
        totalBought: newTotalBought.toFixed(),
        totalBuyCostSol: newTotalCost.toFixed(9),
        remainingTokens: newRemaining.toFixed(),
        avgBuyPriceSol: newAvgBuyPrice,
        totalFeesSol: new Decimal(pos.totalFeesSol).plus(feeSol).toFixed(9),
        totalFeesUsd: new Decimal(pos.totalFeesUsd).plus(feeUsd).toFixed(4),
        tokenSymbol: trade.tokenSymbol ?? pos.tokenSymbol,
        lastTradeAt: trade.blockTime,
        updatedAt: new Date(),
      })
      .where(eq(tokenPositions.id, pos.id));
  } else {
    // SELL: realized PNL = sellRevenue - (avgBuyPrice × tokensSold) - fees
    const prevSold = new Decimal(pos.totalSold);
    const prevRevenue = new Decimal(pos.totalSellRevenueSol);
    const prevRemaining = new Decimal(pos.remainingTokens);
    const avgBuyPrice = pos.avgBuyPriceSol
      ? new Decimal(pos.avgBuyPriceSol)
      : new Decimal(0);

    const costBasis = avgBuyPrice.times(tokenAmount);
    const realizedPnlSol = solAmount.minus(costBasis).minus(feeSol);
    const realizedPnlUsd = realizedPnlSol.times(trade.solPriceUsd);

    const newTotalSold = prevSold.plus(tokenAmount);
    const newRevenue = prevRevenue.plus(solAmount);
    const newRemaining = Decimal.max(prevRemaining.minus(tokenAmount), 0);

    await db
      .update(tokenPositions)
      .set({
        totalSold: newTotalSold.toFixed(),
        totalSellRevenueSol: newRevenue.toFixed(9),
        remainingTokens: newRemaining.toFixed(),
        realizedPnlSol: new Decimal(pos.realizedPnlSol)
          .plus(realizedPnlSol)
          .toFixed(9),
        realizedPnlUsd: new Decimal(pos.realizedPnlUsd)
          .plus(realizedPnlUsd)
          .toFixed(4),
        totalFeesSol: new Decimal(pos.totalFeesSol).plus(feeSol).toFixed(9),
        totalFeesUsd: new Decimal(pos.totalFeesUsd).plus(feeUsd).toFixed(4),
        tokenSymbol: trade.tokenSymbol ?? pos.tokenSymbol,
        lastTradeAt: trade.blockTime,
        updatedAt: new Date(),
      })
      .where(eq(tokenPositions.id, pos.id));
  }
}
