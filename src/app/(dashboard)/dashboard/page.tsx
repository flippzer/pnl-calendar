"use client";

import { SummaryCards } from "@/components/dashboard/summary-cards";
import { PnlChart } from "@/components/dashboard/pnl-chart";
import { RecentTrades } from "@/components/dashboard/recent-trades";
import { FeeBreakdownChart } from "@/components/dashboard/fee-breakdown-chart";
import { TopTokens } from "@/components/dashboard/top-tokens";
import { Skeleton } from "@/components/ui/skeleton";
import { usePnlSummary, useCalendarData } from "@/lib/hooks/use-pnl";
import { useTrades } from "@/lib/hooks/use-trades";
import { format, startOfMonth, endOfMonth } from "date-fns";

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const now = new Date();
  const currentMonth = format(now, "yyyy-MM");
  const monthStart = startOfMonth(now).toISOString();
  const monthEnd = endOfMonth(now).toISOString();

  const { data: summary, isLoading: summaryLoading, error: summaryError } = usePnlSummary(monthStart, monthEnd);
  const { data: calendar, isLoading: calendarLoading } = useCalendarData(currentMonth);
  const { data: tradesData, isLoading: tradesLoading } = useTrades({ limit: 15, sortBy: "blockTime", sortOrder: "desc" });

  if (summaryLoading && calendarLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <DashboardSkeleton />
      </div>
    );
  }

  if (summaryError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center text-destructive">
          Failed to load dashboard data. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {summary && <SummaryCards summary={summary} />}

      {calendarLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : (
        calendar && <PnlChart days={calendar.days} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {tradesLoading ? (
          <Skeleton className="h-80 rounded-xl" />
        ) : (
          tradesData && <RecentTrades trades={tradesData.items} />
        )}
        {summary && (
          <FeeBreakdownChart breakdown={summary.feeBreakdownByTerminal} />
        )}
      </div>
    </div>
  );
}
