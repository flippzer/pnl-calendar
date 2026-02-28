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
import type { TerminalConfig } from "@/types";

export interface TerminalFormData {
  displayName: string;
  feePercent: number;
  feeDescription: string;
  programIds: string[];
  feeRecipients: string[];
}

interface TerminalFeeFormProps {
  terminal?: TerminalConfig;
  open: boolean;
  onSubmit: (data: TerminalFormData) => void;
  onCancel: () => void;
}

export function TerminalFeeForm({
  terminal,
  open,
  onSubmit,
  onCancel,
}: TerminalFeeFormProps) {
  const isEdit = !!terminal;
  const [displayName, setDisplayName] = useState(terminal?.displayName ?? "");
  const [feePercent, setFeePercent] = useState(terminal?.feePercent ?? "0");
  const [feeDescription, setFeeDescription] = useState(
    terminal?.feeDescription ?? ""
  );
  const [programIds, setProgramIds] = useState(
    terminal?.programIds?.join(", ") ?? ""
  );
  const [feeRecipients, setFeeRecipients] = useState(
    terminal?.feeRecipients?.join(", ") ?? ""
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const name = displayName.trim();
    if (!name) {
      setError("Display name is required.");
      return;
    }

    const fee = parseFloat(feePercent);
    if (isNaN(fee) || fee < 0 || fee > 100) {
      setError("Fee must be between 0 and 100.");
      return;
    }

    const parsedProgramIds = programIds
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedRecipients = feeRecipients
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    onSubmit({
      displayName: name,
      feePercent: fee,
      feeDescription: feeDescription.trim(),
      programIds: parsedProgramIds,
      feeRecipients: parsedRecipients,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${terminal.displayName}` : "Add Custom Terminal"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update terminal fee configuration."
              : "Configure a custom terminal for fee tracking."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="terminal-name">Display Name</Label>
            <Input
              id="terminal-name"
              placeholder="e.g. My Terminal"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="terminal-fee">Fee Percentage</Label>
            <Input
              id="terminal-fee"
              type="number"
              min="0"
              max="100"
              step="0.0001"
              placeholder="1.0"
              value={feePercent}
              onChange={(e) => setFeePercent(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Enter a value between 0 and 100 (up to 4 decimal places).
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="terminal-desc">
              Fee Description{" "}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Input
              id="terminal-desc"
              placeholder="e.g. 1% platform fee on all swaps"
              value={feeDescription}
              onChange={(e) => setFeeDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="terminal-programs">
              Program IDs{" "}
              <span className="text-muted-foreground font-normal">
                (optional, comma-separated)
              </span>
            </Label>
            <Input
              id="terminal-programs"
              placeholder="Program1..., Program2..."
              value={programIds}
              onChange={(e) => setProgramIds(e.target.value)}
              className="font-mono text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="terminal-recipients">
              Fee Recipients{" "}
              <span className="text-muted-foreground font-normal">
                (optional, comma-separated)
              </span>
            </Label>
            <Input
              id="terminal-recipients"
              placeholder="Address1..., Address2..."
              value={feeRecipients}
              onChange={(e) => setFeeRecipients(e.target.value)}
              className="font-mono text-sm"
            />
          </div>

          {error && (
            <p className="text-sm text-destructive flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5" />
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">{isEdit ? "Save Changes" : "Add Terminal"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
