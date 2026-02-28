"use client";

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { TradeRow } from "./trade-row";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Trade } from "@/types";

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

interface TradeTableProps {
  trades: Trade[];
  pagination: PaginationInfo;
  onPageChange: (page: number) => void;
}

export function TradeTable({ trades, pagination, onPageChange }: TradeTableProps) {
  const totalPages = Math.ceil(pagination.total / pagination.limit);

  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date/Time</TableHead>
            <TableHead>Token</TableHead>
            <TableHead>Terminal</TableHead>
            <TableHead>Direction</TableHead>
            <TableHead className="text-right">Amount (SOL)</TableHead>
            <TableHead className="text-right">Fees (USD)</TableHead>
            <TableHead className="text-right">PNL</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {trades.map((trade) => (
            <TradeRow key={trade.id} trade={trade} />
          ))}
        </TableBody>
      </Table>

      {/* Pagination */}
      <div className="flex items-center justify-between border-t px-2 py-4">
        <p className="text-sm text-muted-foreground">
          Page {pagination.page} of {totalPages} ({pagination.total} trades)
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.hasMore}
            onClick={() => onPageChange(pagination.page + 1)}
          >
            Next
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
