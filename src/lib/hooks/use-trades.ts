"use client";

import { useQuery } from "@tanstack/react-query";
import type { Trade, ApiResponse, PaginatedResponse } from "@/types";

export interface TradeFiltersParam {
  page?: number;
  limit?: number;
  walletId?: string;
  terminalSlug?: string;
  tokenMint?: string;
  direction?: "buy" | "sell";
  startDate?: string;
  endDate?: string;
  sortBy?: "blockTime" | "solAmount" | "totalFeesUsd";
  sortOrder?: "asc" | "desc";
}

export function useTrades(filters?: TradeFiltersParam) {
  return useQuery<PaginatedResponse<Trade>>({
    queryKey: ["trades", filters],
    enabled: filters !== undefined,
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters!).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
          params.set(key, String(value));
        }
      });
      const res = await fetch(`/api/trades?${params.toString()}`);
      const data: ApiResponse<PaginatedResponse<Trade>> = await res.json();
      if (!data.success) throw new Error("Failed to fetch trades");
      return data.data;
    },
  });
}
