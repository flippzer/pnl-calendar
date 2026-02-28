"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LIMITS } from "@/lib/utils/constants";

interface AddWalletDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (data: { address: string; label?: string }) => void;
  currentWalletCount?: number;
}

const BASE58_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function AddWalletDialog({
  open,
  onClose,
  onAdd,
  currentWalletCount = 0,
}: AddWalletDialogProps) {
  const [address, setAddress] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  const atLimit = currentWalletCount >= LIMITS.MAX_WALLETS_PER_USER;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = address.trim();
    if (!trimmed) {
      setError("Wallet address is required.");
      return;
    }
    if (!BASE58_REGEX.test(trimmed)) {
      setError("Invalid Solana address. Must be a valid base58 string (32-44 characters).");
      return;
    }
    if (atLimit) {
      setError(`Maximum of ${LIMITS.MAX_WALLETS_PER_USER} wallets reached.`);
      return;
    }

    onAdd({ address: trimmed, label: label.trim() || undefined });
    setAddress("");
    setLabel("");
    setError(null);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setAddress("");
      setLabel("");
      setError(null);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Wallet</DialogTitle>
          <DialogDescription>
            Add a Solana wallet address to track trades and PNL.
          </DialogDescription>
        </DialogHeader>

        {atLimit && (
          <div className="flex items-start gap-2 rounded-md bg-yellow-500/10 p-3 text-sm text-yellow-400">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              You&apos;ve reached the maximum of {LIMITS.MAX_WALLETS_PER_USER}{" "}
              wallets. Remove an existing wallet to add a new one.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="wallet-address">Wallet Address</Label>
            <Input
              id="wallet-address"
              placeholder="e.g. 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (error) setError(null);
              }}
              className="font-mono text-sm"
              aria-invalid={!!error}
              disabled={atLimit}
            />
            {error && (
              <p className="text-sm text-destructive flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5" />
                {error}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="wallet-label">
              Label <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Input
              id="wallet-label"
              placeholder="e.g. Main Trading Wallet"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              disabled={atLimit}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={atLimit}>
              Add Wallet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
