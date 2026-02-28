"use client";

import { useState } from "react";
import { Plus, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { TerminalCard } from "./terminal-card";
import { TerminalFeeForm, type TerminalFormData } from "./terminal-fee-form";
import type { TerminalConfig } from "@/types";

interface TerminalListProps {
  terminals: TerminalConfig[];
  onUpdate: (id: string, data: Partial<TerminalConfig>) => void;
}

export function TerminalList({ terminals, onUpdate }: TerminalListProps) {
  const [editingTerminal, setEditingTerminal] = useState<TerminalConfig | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const handleEditSubmit = (data: TerminalFormData) => {
    if (editingTerminal) {
      onUpdate(editingTerminal.id, {
        displayName: data.displayName,
        feePercent: String(data.feePercent),
        feeDescription: data.feeDescription || null,
        programIds: data.programIds.length > 0 ? data.programIds : null,
        feeRecipients: data.feeRecipients.length > 0 ? data.feeRecipients : null,
      });
      setEditingTerminal(null);
    }
  };

  const handleAddSubmit = (_data: TerminalFormData) => {
    // In S10, this will call the API to create a new terminal
    setAddOpen(false);
  };

  if (terminals.length === 0) {
    return (
      <EmptyState
        icon={<Monitor />}
        title="No terminals configured"
        description="Configure trading terminals to track platform fees accurately."
        action={{ label: "Add Terminal", onClick: () => setAddOpen(true) }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Terminals ({terminals.length})
        </h2>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Custom Terminal
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {terminals.map((terminal) => (
          <TerminalCard
            key={terminal.id}
            terminal={terminal}
            onEdit={() => setEditingTerminal(terminal)}
          />
        ))}
      </div>

      <TerminalFeeForm
        terminal={editingTerminal ?? undefined}
        open={!!editingTerminal}
        onSubmit={handleEditSubmit}
        onCancel={() => setEditingTerminal(null)}
      />

      <TerminalFeeForm
        open={addOpen}
        onSubmit={handleAddSubmit}
        onCancel={() => setAddOpen(false)}
      />
    </div>
  );
}
