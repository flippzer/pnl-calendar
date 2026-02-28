"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Search, X } from "lucide-react";
import type { Wallet, TerminalConfig } from "@/types";

export interface TradeFilters {
  walletId?: string;
  terminalSlug?: string;
  direction?: "buy" | "sell";
  tokenSearch?: string;
  startDate?: string;
  endDate?: string;
}

interface TradeFiltersBarProps {
  filters: TradeFilters;
  onFilterChange: (filters: TradeFilters) => void;
  wallets: Wallet[];
  terminals: TerminalConfig[];
}

export function TradeFiltersBar({
  filters,
  onFilterChange,
  wallets,
  terminals,
}: TradeFiltersBarProps) {
  const hasFilters = Object.values(filters).some((v) => v !== undefined && v !== "");

  return (
    <Card>
      <CardContent className="py-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Wallet selector */}
          <select
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={filters.walletId ?? ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                walletId: e.target.value || undefined,
              })
            }
          >
            <option value="">All Wallets</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.label ?? `${w.address.slice(0, 4)}...${w.address.slice(-4)}`}
              </option>
            ))}
          </select>

          {/* Terminal selector */}
          <select
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={filters.terminalSlug ?? ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                terminalSlug: e.target.value || undefined,
              })
            }
          >
            <option value="">All Terminals</option>
            {terminals.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.displayName}
              </option>
            ))}
          </select>

          {/* Direction filter */}
          <select
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={filters.direction ?? ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                direction: (e.target.value as "buy" | "sell") || undefined,
              })
            }
          >
            <option value="">All Directions</option>
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>

          {/* Date range */}
          <input
            type="date"
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={filters.startDate ?? ""}
            onChange={(e) =>
              onFilterChange({ ...filters, startDate: e.target.value || undefined })
            }
            placeholder="Start date"
          />
          <input
            type="date"
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={filters.endDate ?? ""}
            onChange={(e) =>
              onFilterChange({ ...filters, endDate: e.target.value || undefined })
            }
            placeholder="End date"
          />

          {/* Token search */}
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 w-[160px] pl-8"
              placeholder="Token search..."
              value={filters.tokenSearch ?? ""}
              onChange={(e) =>
                onFilterChange({
                  ...filters,
                  tokenSearch: e.target.value || undefined,
                })
              }
            />
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onFilterChange({})}
            >
              <X className="mr-1 h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
