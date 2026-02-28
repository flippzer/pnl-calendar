"use client";

import { cn } from "@/lib/utils";
import { PNL_COLORS } from "@/lib/utils/constants";
import { formatUSD } from "@/lib/utils/format";
import type { CalendarDay } from "@/types";

interface CalendarDayCellProps {
  day: CalendarDay;
  onClick: () => void;
}

function getPnlBackground(netPnlUsd: string): string {
  const val = parseFloat(netPnlUsd);
  if (val === 0) return "";
  const absVal = Math.abs(val);
  // Clamp opacity between 0.05 and 0.35 based on magnitude
  const opacity = Math.min(0.35, Math.max(0.05, absVal / 1000));
  const color = val > 0 ? PNL_COLORS.positive : PNL_COLORS.negative;
  return `${color}${Math.round(opacity * 255)
    .toString(16)
    .padStart(2, "0")}`;
}

export function CalendarDayCell({ day, onClick }: CalendarDayCellProps) {
  const pnl = parseFloat(day.netPnlUsd);
  const hasTrades = day.tradeCount > 0;

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative flex h-24 w-full flex-col items-start rounded-lg border p-2 text-left transition-colors",
        hasTrades
          ? "hover:border-foreground/20 cursor-pointer"
          : "cursor-default opacity-60"
      )}
      style={{
        backgroundColor: hasTrades ? getPnlBackground(day.netPnlUsd) : undefined,
      }}
    >
      <span className="text-xs font-medium text-muted-foreground">
        {new Date(day.date + "T00:00:00").getDate()}
      </span>
      {hasTrades && (
        <>
          <span
            className={cn(
              "mt-auto text-sm font-semibold tabular-nums",
              pnl > 0 && "text-[var(--color-pnl-positive)]",
              pnl < 0 && "text-[var(--color-pnl-negative)]",
              pnl === 0 && "text-muted-foreground"
            )}
          >
            {pnl > 0 ? "+" : ""}
            {formatUSD(day.netPnlUsd)}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {day.tradeCount} trade{day.tradeCount !== 1 ? "s" : ""}
          </span>
        </>
      )}
    </button>
  );
}
