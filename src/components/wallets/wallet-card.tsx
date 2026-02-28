"use client";

import { useState } from "react";
import {
  RefreshCw,
  RotateCcw,
  Trash2,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { WalletAddress } from "@/components/shared/wallet-address";
import { PnlValue } from "@/components/shared/pnl-value";
import type { Wallet } from "@/types";
import { formatNumber } from "@/lib/utils/format";

interface WalletCardProps {
  wallet: Wallet;
  onSync: (fullResync?: boolean) => void;
  onDelete: () => void;
  onRename: (label: string) => void;
  onToggleActive: (isActive: boolean) => void;
}

const syncStatusConfig = {
  idle: {
    label: "Idle",
    className: "bg-muted text-muted-foreground",
    icon: null,
  },
  syncing: {
    label: "Syncing",
    className: "bg-blue-500/15 text-blue-400 border-blue-500/20",
    icon: <Loader2 className="h-3 w-3 animate-spin" />,
  },
  completed: {
    label: "Synced",
    className: "bg-green-500/15 text-green-400 border-green-500/20",
    icon: <CheckCircle2 className="h-3 w-3" />,
  },
  failed: {
    label: "Failed",
    className: "bg-red-500/15 text-red-400 border-red-500/20",
    icon: <XCircle className="h-3 w-3" />,
  },
} as const;

export function WalletCard({ wallet, onSync, onDelete, onRename, onToggleActive }: WalletCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(wallet.label || "");
  const status = syncStatusConfig[wallet.syncStatus];

  const lastSynced = wallet.lastSyncedAt
    ? new Date(wallet.lastSyncedAt).toLocaleString()
    : "Never";

  return (
    <>
      <Card className="group">
        <CardContent className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {editing ? (
                <div className="flex items-center gap-1">
                  <input
                    autoFocus
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        onRename(editLabel.trim());
                        setEditing(false);
                      } else if (e.key === "Escape") {
                        setEditLabel(wallet.label || "");
                        setEditing(false);
                      }
                    }}
                    className="h-6 w-full rounded border border-border bg-background px-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-ring"
                    maxLength={50}
                  />
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => {
                      onRename(editLabel.trim());
                      setEditing(false);
                    }}
                    aria-label="Save label"
                  >
                    <Check className="h-3.5 w-3.5 text-green-400" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => {
                      setEditLabel(wallet.label || "");
                      setEditing(false);
                    }}
                    aria-label="Cancel edit"
                  >
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1 group/label">
                  <h3 className="font-medium truncate">
                    {wallet.label || "Unnamed Wallet"}
                  </h3>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => {
                      setEditLabel(wallet.label || "");
                      setEditing(true);
                    }}
                    aria-label="Rename wallet"
                    className="opacity-0 group-hover/label:opacity-100 transition-opacity"
                  >
                    <Pencil className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </div>
              )}
              <WalletAddress address={wallet.address} chars={6} />
            </div>
            <Badge variant="outline" className={status.className}>
              {status.icon}
              {status.label}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Last synced</p>
              <p className="text-xs">{lastSynced}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Trades</p>
              <p>{formatNumber(wallet.tradeCount)}</p>
            </div>
            <div className="col-span-2">
              <p className="text-muted-foreground text-xs">Total PNL</p>
              <PnlValue value={wallet.totalPnlUsd} currency="USD" showSign />
            </div>
          </div>

          {wallet.syncStatus === "failed" && wallet.syncError && (
            <div className="flex items-start gap-2 rounded-md bg-red-500/10 p-2 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              <span>{wallet.syncError}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              <Switch
                checked={wallet.isActive}
                onCheckedChange={onToggleActive}
                aria-label="Toggle wallet active"
              />
              <span className="text-xs text-muted-foreground">Active</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onSync(false)}
                disabled={wallet.syncStatus === "syncing"}
                aria-label="Sync wallet"
                title="Sync new trades"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onSync(true)}
                disabled={wallet.syncStatus === "syncing"}
                aria-label="Full resync"
                title="Full resync (re-fetch all trades)"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setConfirmOpen(true)}
                aria-label="Delete wallet"
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Wallet</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;
              {wallet.label || "Unnamed Wallet"}&rdquo;? This will remove all
              associated trade data. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                onDelete();
                setConfirmOpen(false);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
