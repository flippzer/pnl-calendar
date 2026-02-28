"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { TerminalConfig, ApiResponse } from "@/types";

export function useTerminals() {
  return useQuery<TerminalConfig[]>({
    queryKey: ["terminals"],
    queryFn: async () => {
      const res = await fetch("/api/terminals");
      const data: ApiResponse<TerminalConfig[]> = await res.json();
      if (!data.success) throw new Error("Failed to fetch terminals");
      return data.data;
    },
  });
}

export function useAddTerminal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      slug: string;
      displayName: string;
      feePercent: number;
      feeDescription?: string;
      programIds?: string[];
      feeRecipients?: string[];
    }) => {
      const res = await fetch("/api/terminals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message ?? "Failed to add terminal");
      return data.data as TerminalConfig;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["terminals"] }),
  });
}

export function useUpdateTerminal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: {
      id: string;
      displayName?: string;
      feePercent?: number;
      feeDescription?: string;
      isActive?: boolean;
      programIds?: string[];
      feeRecipients?: string[];
    }) => {
      const res = await fetch(`/api/terminals/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message ?? "Failed to update terminal");
      return data.data as TerminalConfig;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["terminals"] }),
  });
}

export function useDeleteTerminal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (terminalId: string) => {
      const res = await fetch(`/api/terminals/${terminalId}`, { method: "DELETE" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message ?? "Failed to delete terminal");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["terminals"] }),
  });
}
