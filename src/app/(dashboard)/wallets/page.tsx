"use client";

import { useState } from "react";
import { WalletList } from "@/components/wallets/wallet-list";
import { AddWalletDialog } from "@/components/wallets/add-wallet-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useWallets, useAddWallet, useUpdateWallet, useDeleteWallet } from "@/lib/hooks/use-wallets";
import { useSyncWallet } from "@/lib/hooks/use-sync";
import { toast } from "sonner";

export default function WalletsPage() {
  const [addOpen, setAddOpen] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);

  const { data: wallets, isLoading, error } = useWallets();
  const addWallet = useAddWallet();
  const updateWallet = useUpdateWallet();
  const deleteWallet = useDeleteWallet();
  const syncWallet = useSyncWallet();

  const handleSync = (walletId: string, fullResync?: boolean) => {
    syncWallet.mutate(
      { walletId, fullResync },
      {
        onSuccess: () => toast.success(fullResync ? "Full resync started" : "Wallet sync started"),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleSyncAll = async () => {
    if (!wallets?.length) return;
    setSyncingAll(true);
    const active = wallets.filter((w) => w.isActive);
    for (const wallet of active) {
      try {
        await syncWallet.mutateAsync({ walletId: wallet.id, fullResync: true });
      } catch {
        // continue syncing remaining wallets
      }
    }
    setSyncingAll(false);
    toast.success("All wallets synced");
  };

  const handleToggleActive = (walletId: string, isActive: boolean) => {
    updateWallet.mutate(
      { walletId, isActive },
      {
        onSuccess: () => toast.success(isActive ? "Wallet enabled" : "Wallet disabled"),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleRename = (walletId: string, label: string) => {
    updateWallet.mutate(
      { walletId, label: label || undefined },
      {
        onSuccess: () => toast.success("Wallet renamed"),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleDelete = (walletId: string) => {
    deleteWallet.mutate(walletId, {
      onSuccess: () => toast.success("Wallet removed"),
      onError: (err) => toast.error(err.message),
    });
  };

  const handleAdd = (data: { address: string; label?: string }) => {
    addWallet.mutate(data, {
      onSuccess: () => {
        toast.success("Wallet added");
        setAddOpen(false);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Wallets</h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Wallets</h1>
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center text-destructive">
          Failed to load wallets. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Wallets</h1>

      <WalletList
        wallets={wallets ?? []}
        onSync={handleSync}
        onSyncAll={handleSyncAll}
        isSyncingAll={syncingAll}
        onDelete={handleDelete}
        onRename={handleRename}
        onToggleActive={handleToggleActive}
        onAdd={() => setAddOpen(true)}
      />

      <AddWalletDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={handleAdd}
        currentWalletCount={wallets?.length ?? 0}
      />
    </div>
  );
}
