"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Wallet, ApiResponse } from "@/types";

export function useWallets() {
  return useQuery<Wallet[]>({
    queryKey: ["wallets"],
    queryFn: async () => {
      const res = await fetch("/api/wallets");
      const data: ApiResponse<Wallet[]> = await res.json();
      if (!data.success) throw new Error("Failed to fetch wallets");
      return data.data;
    },
  });
}

export function useAddWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { address: string; label?: string }) => {
      const res = await fetch("/api/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message ?? "Failed to add wallet");
      return data.data as Wallet;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wallets"] }),
  });
}

export function useUpdateWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ walletId, ...input }: { walletId: string; label?: string; isActive?: boolean }) => {
      const res = await fetch(`/api/wallets/${walletId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message ?? "Failed to update wallet");
      return data.data as Wallet;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wallets"] }),
  });
}

export function useDeleteWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (walletId: string) => {
      const res = await fetch(`/api/wallets/${walletId}`, { method: "DELETE" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message ?? "Failed to delete wallet");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wallets"] }),
  });
}
