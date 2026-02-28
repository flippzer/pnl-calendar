"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PnlValue } from "@/components/shared/pnl-value";
import { SolAmount } from "@/components/shared/sol-amount";
import { TokenBadge } from "@/components/shared/token-badge";
import type { Trade } from "@/types";

interface RecentTradesProps {
  trades: Trade[];
}

export function RecentTrades({ trades }: RecentTradesProps) {
  const recent = trades.slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Trades</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Token</TableHead>
              <TableHead>Direction</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Fees</TableHead>
              <TableHead className="text-right">Net PNL</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recent.map((trade) => (
              <TableRow
                key={trade.id}
                className="cursor-pointer"
                onClick={() => {
                  /* placeholder — will navigate to trade detail */
                }}
              >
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
                <TableCell className="text-right">
                  <SolAmount amount={trade.solAmount} />
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  <SolAmount amount={trade.fees.totalFeeSOL} decimals={4} />
                </TableCell>
                <TableCell className="text-right">
                  <PnlValue
                    value={trade.direction === "sell" ? trade.solAmount : `-${trade.solAmount}`}
                    currency="SOL"
                    size="sm"
                    showSign
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
