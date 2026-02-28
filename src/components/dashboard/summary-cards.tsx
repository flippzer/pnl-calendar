"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PnlValue } from "@/components/shared/pnl-value";
import { SolAmount } from "@/components/shared/sol-amount";
import { UsdAmount } from "@/components/shared/usd-amount";
import { formatPercent, formatNumber } from "@/lib/utils/format";
import type { PnlSummary } from "@/types";
import { TrendingUp, BarChart3, Receipt, CalendarDays } from "lucide-react";

interface SummaryCardsProps {
  summary: PnlSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Total Net PNL */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
            Net PNL
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PnlValue value={summary.netPnlSol} currency="SOL" size="lg" showSign />
          <div className="mt-1">
            <PnlValue value={summary.netPnlUsd} currency="USD" size="sm" showSign />
          </div>
        </CardContent>
      </Card>

      {/* Total Trades */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <BarChart3 className="h-4 w-4" />
            Total Trades
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xl font-semibold">
            {formatNumber(summary.totalTrades)}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Win rate: {formatPercent(summary.winRate)}
          </p>
        </CardContent>
      </Card>

      {/* Total Fees Paid */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Receipt className="h-4 w-4" />
            Total Fees
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xl font-semibold">
            <SolAmount amount={summary.totalFeesSol} />
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            <UsdAmount amount={summary.totalFeesUsd} />
          </div>
        </CardContent>
      </Card>

      {/* Best / Worst Day */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            Best / Worst Day
          </CardTitle>
        </CardHeader>
        <CardContent>
          {summary.bestDay ? (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Best:</span>
              <PnlValue value={summary.bestDay.netPnlUsd} currency="USD" size="sm" showSign />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No data</p>
          )}
          {summary.worstDay && (
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Worst:</span>
              <PnlValue value={summary.worstDay.netPnlUsd} currency="USD" size="sm" showSign />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
