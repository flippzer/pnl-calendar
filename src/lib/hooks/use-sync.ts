"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useSyncWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      walletId,
      fullResync = false,
    }: {
      walletId: string;
      fullResync?: boolean;
    }) => {
      const res = await fetch(`/api/wallets/${walletId}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullResync }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message ?? "Failed to sync wallet");
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallets"] });
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
      queryClient.invalidateQueries({ queryKey: ["pnl-summary"] });
      queryClient.invalidateQueries({ queryKey: ["fee-breakdown"] });
    },
  });
}
