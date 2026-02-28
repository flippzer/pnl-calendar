"use client";

import { TerminalList } from "@/components/terminals/terminal-list";
import { Skeleton } from "@/components/ui/skeleton";
import { useTerminals, useUpdateTerminal } from "@/lib/hooks/use-terminals";
import { toast } from "sonner";
import type { TerminalConfig } from "@/types";

export default function TerminalsPage() {
  const { data: terminals, isLoading, error } = useTerminals();
  const updateTerminal = useUpdateTerminal();

  const handleUpdate = (id: string, data: Partial<TerminalConfig>) => {
    updateTerminal.mutate(
      {
        id,
        ...(data.displayName !== undefined && { displayName: data.displayName }),
        ...(data.feePercent !== undefined && { feePercent: parseFloat(data.feePercent) }),
        ...(data.feeDescription !== undefined && { feeDescription: data.feeDescription ?? undefined }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.programIds !== undefined && { programIds: data.programIds ?? undefined }),
        ...(data.feeRecipients !== undefined && { feeRecipients: data.feeRecipients ?? undefined }),
      },
      {
        onSuccess: () => toast.success("Terminal updated"),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Terminals</h1>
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
        <h1 className="text-2xl font-bold">Terminals</h1>
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center text-destructive">
          Failed to load terminals. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Terminals</h1>

      <TerminalList terminals={terminals ?? []} onUpdate={handleUpdate} />
    </div>
  );
}
