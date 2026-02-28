"use client";

import { TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PnlValue } from "@/components/shared/pnl-value";
import { SolAmount } from "@/components/shared/sol-amount";
import { UsdAmount } from "@/components/shared/usd-amount";
import { TokenBadge } from "@/components/shared/token-badge";
import { TerminalBadge } from "@/components/shared/terminal-badge";
import type { Trade } from "@/types";

interface TradeRowProps {
  trade: Trade;
}

export function TradeRow({ trade }: TradeRowProps) {
  return (
    <TableRow>
      <TableCell className="text-muted-foreground">
        {new Date(trade.blockTime).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })}{" "}
        {new Date(trade.blockTime).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </TableCell>
      <TableCell>
        <TokenBadge symbol={trade.tokenSymbol} />
      </TableCell>
      <TableCell>
        <TerminalBadge slug={trade.terminalSlug} name={trade.terminalName} />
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
        <UsdAmount amount={trade.fees.totalFeeUSD} />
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
  );
}
