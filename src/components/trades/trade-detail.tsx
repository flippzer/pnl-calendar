"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SolAmount } from "@/components/shared/sol-amount";
import { UsdAmount } from "@/components/shared/usd-amount";
import { TokenBadge } from "@/components/shared/token-badge";
import { TerminalBadge } from "@/components/shared/terminal-badge";
import { WalletAddress } from "@/components/shared/wallet-address";
import { ExternalLink } from "lucide-react";
import type { Trade } from "@/types";

interface TradeDetailProps {
  trade: Trade;
}

function FeeRow({ label, sol, usd }: { label: string; sol: string; usd: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="text-right">
        <SolAmount amount={sol} className="text-sm" />
        <span className="ml-2 text-xs text-muted-foreground">
          (<UsdAmount amount={usd} />)
        </span>
      </div>
    </div>
  );
}

export function TradeDetail({ trade }: TradeDetailProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <TokenBadge symbol={trade.tokenSymbol} />
          <Badge
            variant={trade.direction === "buy" ? "default" : "destructive"}
            className="capitalize"
          >
            {trade.direction}
          </Badge>
          <TerminalBadge slug={trade.terminalSlug} name={trade.terminalName} />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Trade info */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">Amount</p>
            <SolAmount amount={trade.solAmount} className="text-sm font-medium" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Token Amount</p>
            <p className="text-sm font-medium tabular-nums">{trade.tokenAmount}</p>
          </div>
          {trade.pricePerTokenUsd && (
            <div>
              <p className="text-xs text-muted-foreground">Price per Token</p>
              <UsdAmount amount={trade.pricePerTokenUsd} className="text-sm font-medium" decimals={6} />
            </div>
          )}
          <div>
            <p className="text-xs text-muted-foreground">Wallet</p>
            <WalletAddress address={trade.walletAddress} />
          </div>
        </div>

        {/* Fee breakdown */}
        <div>
          <h4 className="mb-2 text-sm font-medium">Fee Breakdown</h4>
          <div className="divide-y rounded-lg border px-3">
            <FeeRow label="Gas Fee" sol={trade.fees.gasFeeSOL} usd={trade.fees.gasFeeUSD} />
            <FeeRow label="Priority Fee" sol={trade.fees.priorityFeeSOL} usd={trade.fees.priorityFeeUSD} />
            <FeeRow label="Platform Fee" sol={trade.fees.platformFeeSOL} usd={trade.fees.platformFeeUSD} />
            <div className="flex items-center justify-between py-1.5 font-medium">
              <span className="text-sm">Total Fees</span>
              <div className="text-right">
                <SolAmount amount={trade.fees.totalFeeSOL} className="text-sm" />
                <span className="ml-2 text-xs text-muted-foreground">
                  (<UsdAmount amount={trade.fees.totalFeeUSD} />)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction link */}
        <div>
          <a
            href={`https://solscan.io/tx/${trade.txSignature}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View on Solscan
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
