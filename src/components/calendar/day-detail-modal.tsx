"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { PnlValue } from "@/components/shared/pnl-value";
import { SolAmount } from "@/components/shared/sol-amount";
import { TokenBadge } from "@/components/shared/token-badge";
import { TerminalBadge } from "@/components/shared/terminal-badge";
import type { Trade } from "@/types";

type SortOption = "earliest" | "latest" | "biggest" | "smallest";

const SORT_LABELS: Record<SortOption, string> = {
  earliest: "Earliest first",
  latest: "Latest first",
  biggest: "Biggest amount",
  smallest: "Smallest amount",
};

function sortTrades(trades: Trade[], sort: SortOption): Trade[] {
  const sorted = [...trades];
  switch (sort) {
    case "earliest":
      return sorted.sort(
        (a, b) => new Date(a.blockTime).getTime() - new Date(b.blockTime).getTime()
      );
    case "latest":
      return sorted.sort(
        (a, b) => new Date(b.blockTime).getTime() - new Date(a.blockTime).getTime()
      );
    case "biggest":
      return sorted.sort(
        (a, b) => parseFloat(b.solAmount) - parseFloat(a.solAmount)
      );
    case "smallest":
      return sorted.sort(
        (a, b) => parseFloat(a.solAmount) - parseFloat(b.solAmount)
      );
  }
}

interface DayDetailModalProps {
  date: string;
  trades: Trade[];
  open: boolean;
  onClose: () => void;
}

export function DayDetailModal({
  date,
  trades,
  open,
  onClose,
}: DayDetailModalProps) {
  const [sort, setSort] = useState<SortOption>("earliest");

  const sortedTrades = useMemo(() => sortTrades(trades, sort), [trades, sort]);

  const totalPnlSol = trades.reduce((sum, t) => {
    const val = parseFloat(t.solAmount);
    return sum + (t.direction === "sell" ? val : -val);
  }, 0);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Trades on{" "}
            {new Date(date + "T00:00:00").toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Trades: </span>
              <span className="font-medium">{trades.length}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Net PNL: </span>
              <PnlValue value={String(totalPnlSol)} currency="SOL" size="sm" showSign />
            </div>
          </div>

          <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
            <SelectTrigger className="w-[170px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.entries(SORT_LABELS) as [SortOption, string][]).map(
                ([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                )
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Token</TableHead>
                <TableHead>Dir</TableHead>
                <TableHead>Terminal</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedTrades.map((trade) => (
                <TableRow key={trade.id}>
                  <TableCell className="text-muted-foreground">
                    {new Date(trade.blockTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell>
                    <TokenBadge symbol={trade.tokenSymbol} />
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={trade.direction === "buy" ? "default" : "destructive"}
                      className="capitalize"
                    >
                      {trade.direction}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <TerminalBadge
                      slug={trade.terminalSlug}
                      name={trade.terminalName}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <SolAmount amount={trade.solAmount} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
