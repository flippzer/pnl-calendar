"use client";

import { Plus, RefreshCw, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { WalletCard } from "./wallet-card";
import type { Wallet as WalletType } from "@/types";

interface WalletListProps {
  wallets: WalletType[];
  onSync: (walletId: string, fullResync?: boolean) => void;
  onSyncAll?: () => void;
  isSyncingAll?: boolean;
  onDelete: (walletId: string) => void;
  onRename: (walletId: string, label: string) => void;
  onToggleActive: (walletId: string, isActive: boolean) => void;
  onAdd?: () => void;
}

const sortAlpha = (a: WalletType, b: WalletType) =>
  (a.label || a.address).localeCompare(b.label || b.address);

export function WalletList({ wallets, onSync, onSyncAll, isSyncingAll, onDelete, onRename, onToggleActive, onAdd }: WalletListProps) {
  if (wallets.length === 0) {
    return (
      <EmptyState
        icon={<Wallet />}
        title="No wallets added"
        description="Add a Solana wallet address to start tracking your trades and PNL."
        action={onAdd ? { label: "Add Wallet", onClick: onAdd } : undefined}
      />
    );
  }

  const active = [...wallets].filter((w) => w.isActive).sort(sortAlpha);
  const inactive = [...wallets].filter((w) => !w.isActive).sort(sortAlpha);

  const renderCard = (wallet: WalletType) => (
    <WalletCard
      key={wallet.id}
      wallet={wallet}
      onSync={(fullResync) => onSync(wallet.id, fullResync)}
      onDelete={() => onDelete(wallet.id)}
      onRename={(label) => onRename(wallet.id, label)}
      onToggleActive={(isActive) => onToggleActive(wallet.id, isActive)}
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Wallets ({wallets.length})
        </h2>
        <div className="flex items-center gap-2">
          {onSyncAll && (
            <Button size="sm" variant="outline" onClick={onSyncAll} disabled={isSyncingAll}>
              <RefreshCw className={`h-4 w-4 ${isSyncingAll ? "animate-spin" : ""}`} />
              Sync Active
            </Button>
          )}
          {onAdd && (
            <Button size="sm" onClick={onAdd}>
              <Plus className="h-4 w-4" />
              Add Wallet
            </Button>
          )}
        </div>
      </div>

      {active.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Active ({active.length})</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {active.map(renderCard)}
          </div>
        </div>
      )}

      {inactive.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Inactive ({inactive.length})</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 opacity-60">
            {inactive.map(renderCard)}
          </div>
        </div>
      )}
    </div>
  );
}
