"use client";

import { useQuery } from "@tanstack/react-query";
import type { CalendarResponse, PnlSummary, ApiResponse } from "@/types";

export function useCalendarData(
  month: string,
  filters?: { walletId?: string; terminalSlug?: string }
) {
  return useQuery<CalendarResponse>({
    queryKey: ["calendar", month, filters],
    queryFn: async () => {
      const params = new URLSearchParams({ month });
      if (filters?.walletId) params.set("walletId", filters.walletId);
      if (filters?.terminalSlug) params.set("terminalSlug", filters.terminalSlug);
      const res = await fetch(`/api/pnl/calendar?${params.toString()}`);
      const data: ApiResponse<CalendarResponse> = await res.json();
      if (!data.success) throw new Error("Failed to fetch calendar data");
      return data.data;
    },
  });
}

export function usePnlSummary(
  startDate: string,
  endDate: string,
  filters?: { walletId?: string; terminalSlug?: string }
) {
  return useQuery<PnlSummary>({
    queryKey: ["pnl-summary", startDate, endDate, filters],
    queryFn: async () => {
      const params = new URLSearchParams({ startDate, endDate });
      if (filters?.walletId) params.set("walletId", filters.walletId);
      if (filters?.terminalSlug) params.set("terminalSlug", filters.terminalSlug);
      const res = await fetch(`/api/pnl/summary?${params.toString()}`);
      const data: ApiResponse<PnlSummary> = await res.json();
      if (!data.success) throw new Error("Failed to fetch PNL summary");
      return data.data;
    },
  });
}

export function useFeeBreakdown(
  startDate: string,
  endDate: string,
  walletId?: string
) {
  return useQuery({
    queryKey: ["fee-breakdown", startDate, endDate, walletId],
    queryFn: async () => {
      const params = new URLSearchParams({ startDate, endDate });
      if (walletId) params.set("walletId", walletId);
      const res = await fetch(`/api/pnl/breakdown?${params.toString()}`);
      const data = await res.json();
      if (!data.success) throw new Error("Failed to fetch fee breakdown");
      return data.data;
    },
  });
}
