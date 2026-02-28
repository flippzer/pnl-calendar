"use client";

import { useState } from "react";
import { TradeFiltersBar, type TradeFilters } from "@/components/trades/trade-filters";
import { TradeTable } from "@/components/trades/trade-table";
import { Skeleton } from "@/components/ui/skeleton";
import { useTrades } from "@/lib/hooks/use-trades";
import { useWallets } from "@/lib/hooks/use-wallets";
import { useTerminals } from "@/lib/hooks/use-terminals";

const ITEMS_PER_PAGE = 10;

export default function TradesPage() {
  const [filters, setFilters] = useState<TradeFilters>({});
  const [page, setPage] = useState(1);

  const { data: wallets } = useWallets();
  const { data: terminals } = useTerminals();

  const { data: tradesData, isLoading, error } = useTrades({
    page,
    limit: ITEMS_PER_PAGE,
    walletId: filters.walletId,
    terminalSlug: filters.terminalSlug,
    direction: filters.direction as "buy" | "sell" | undefined,
    tokenMint: filters.tokenSearch,
    sortBy: "blockTime",
    sortOrder: "desc",
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Trade History</h1>

      <TradeFiltersBar
        filters={filters}
        onFilterChange={(f) => {
          setFilters(f);
          setPage(1);
        }}
        wallets={wallets ?? []}
        terminals={terminals ?? []}
      />

      {isLoading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : error ? (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center text-destructive">
          Failed to load trades. Please try again.
        </div>
      ) : (
        tradesData && (
          <TradeTable
            trades={tradesData.items}
            pagination={{
              page: tradesData.page,
              limit: tradesData.limit,
              total: tradesData.total,
              hasMore: tradesData.hasMore,
            }}
            onPageChange={setPage}
          />
        )
      )}
    </div>
  );
}
