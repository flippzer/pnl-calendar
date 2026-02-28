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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TokenBadge } from "@/components/shared/token-badge";
import { PnlValue } from "@/components/shared/pnl-value";
import { SolAmount } from "@/components/shared/sol-amount";
import { UsdAmount } from "@/components/shared/usd-amount";
import type { TokenPosition } from "@/types";

interface TopTokensProps {
  positions: TokenPosition[];
}

function TokenTable({ tokens }: { tokens: TokenPosition[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Token</TableHead>
          <TableHead className="text-right">Realized PNL</TableHead>
          <TableHead className="text-right">Total Fees</TableHead>
          <TableHead className="text-right">Volume</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tokens.map((t) => {
          const volume = String(
            parseFloat(t.totalBuyCostSol) + parseFloat(t.totalSellRevenueSol)
          );
          return (
            <TableRow key={t.tokenMintAddress + t.walletId}>
              <TableCell>
                <TokenBadge symbol={t.tokenSymbol} />
              </TableCell>
              <TableCell className="text-right">
                <PnlValue value={t.realizedPnlSol} currency="SOL" size="sm" showSign />
              </TableCell>
              <TableCell className="text-right text-muted-foreground">
                <SolAmount amount={t.totalFeesSol} />
              </TableCell>
              <TableCell className="text-right text-muted-foreground">
                <SolAmount amount={volume} decimals={2} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export function TopTokens({ positions }: TopTokensProps) {
  const sorted = [...positions].sort(
    (a, b) => parseFloat(b.realizedPnlSol) - parseFloat(a.realizedPnlSol)
  );
  const winners = sorted.slice(0, 5);
  const losers = sorted.slice(-5).reverse();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Tokens</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="winners">
          <TabsList>
            <TabsTrigger value="winners">Winners</TabsTrigger>
            <TabsTrigger value="losers">Losers</TabsTrigger>
          </TabsList>
          <TabsContent value="winners">
            <TokenTable tokens={winners} />
          </TabsContent>
          <TabsContent value="losers">
            <TokenTable tokens={losers} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
