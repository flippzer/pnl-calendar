"use client";

import { Pencil, Monitor } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TerminalBadge } from "@/components/shared/terminal-badge";
import { formatNumber, formatSOL } from "@/lib/utils/format";
import type { TerminalConfig } from "@/types";

interface TerminalCardProps {
  terminal: TerminalConfig;
  onEdit: () => void;
}

export function TerminalCard({ terminal, onEdit }: TerminalCardProps) {
  return (
    <Card className="group">
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted shrink-0">
              <Monitor className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <h3 className="font-medium truncate">{terminal.displayName}</h3>
              <TerminalBadge slug={terminal.slug} name={terminal.displayName} />
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            aria-label={`Edit ${terminal.displayName}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="text-center py-2">
          <p className="text-3xl font-bold tabular-nums">
            {parseFloat(terminal.feePercent).toFixed(2)}%
          </p>
          <p className="text-xs text-muted-foreground mt-1">Platform Fee</p>
        </div>

        {terminal.feeDescription && (
          <p className="text-xs text-muted-foreground">{terminal.feeDescription}</p>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">Trades</p>
            <p>{formatNumber(terminal.tradeCount)}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Total Fees</p>
            <p className="tabular-nums">{formatSOL(terminal.totalFeesCollected)} SOL</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex items-center gap-2">
            <Switch
              checked={terminal.isActive}
              onCheckedChange={() => {}}
              aria-label="Toggle terminal active"
            />
            <span className="text-xs text-muted-foreground">Active</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
