"use client";

import { CalendarDayCell } from "./calendar-day-cell";
import { cn } from "@/lib/utils";
import { PNL_COLORS } from "@/lib/utils/constants";
import { formatUSD } from "@/lib/utils/format";
import type { CalendarDay, CalendarResponse } from "@/types";

interface PnlCalendarProps {
  data: CalendarResponse;
  view?: string;
  onDayClick: (date: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function buildMonthGrid(
  year: number,
  month: number,
  days: CalendarDay[]
): (CalendarDay | null)[] {
  const dayMap = new Map(days.map((d) => [d.date, d]));
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startOffset = firstDay.getDay();

  const grid: (CalendarDay | null)[] = [];

  for (let i = 0; i < startOffset; i++) {
    grid.push(null);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    grid.push(
      dayMap.get(dateStr) ?? {
        date: dateStr,
        tradeCount: 0,
        winCount: 0,
        lossCount: 0,
        grossPnlSol: "0",
        grossPnlUsd: "0",
        totalFeesSol: "0",
        totalFeesUsd: "0",
        netPnlSol: "0",
        netPnlUsd: "0",
        feeBreakdown: {
          gasSol: "0",
          gasUsd: "0",
          prioritySol: "0",
          priorityUsd: "0",
          platformSol: "0",
          platformUsd: "0",
        },
      }
    );
  }

  return grid;
}

interface WeekSummary {
  weekLabel: string;
  dateRange: string;
  tradeCount: number;
  winCount: number;
  netPnlUsd: number;
  totalFeesUsd: number;
  days: CalendarDay[];
}

function buildWeeklySummaries(year: number, month: number, days: CalendarDay[]): WeekSummary[] {
  const dayMap = new Map(days.map((d) => [d.date, d]));
  const daysInMonth = new Date(year, month, 0).getDate();
  const weeks: WeekSummary[] = [];
  let currentWeek: CalendarDay[] = [];
  let weekStart = 1;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayData = dayMap.get(dateStr);
    if (dayData) currentWeek.push(dayData);

    const dayOfWeek = new Date(year, month - 1, d).getDay();
    if (dayOfWeek === 6 || d === daysInMonth) {
      const weekEnd = d;
      weeks.push({
        weekLabel: `Week ${weeks.length + 1}`,
        dateRange: `${String(weekStart).padStart(2, "0")} - ${String(weekEnd).padStart(2, "0")}`,
        tradeCount: currentWeek.reduce((s, day) => s + day.tradeCount, 0),
        winCount: currentWeek.reduce((s, day) => s + day.winCount, 0),
        netPnlUsd: currentWeek.reduce((s, day) => s + parseFloat(day.netPnlUsd), 0),
        totalFeesUsd: currentWeek.reduce((s, day) => s + parseFloat(day.totalFeesUsd), 0),
        days: currentWeek,
      });
      currentWeek = [];
      weekStart = d + 1;
    }
  }

  return weeks;
}

function getPnlColor(val: number): string {
  if (val > 0) return "text-[var(--color-pnl-positive)]";
  if (val < 0) return "text-[var(--color-pnl-negative)]";
  return "text-muted-foreground";
}

function getPnlBg(val: number): string {
  if (val === 0) return "";
  const absVal = Math.abs(val);
  const opacity = Math.min(0.35, Math.max(0.05, absVal / 1000));
  const color = val > 0 ? PNL_COLORS.positive : PNL_COLORS.negative;
  return `${color}${Math.round(opacity * 255).toString(16).padStart(2, "0")}`;
}

export function PnlCalendar({ data, view = "daily", onDayClick }: PnlCalendarProps) {
  const [yearStr, monthStr] = data.startDate.split("-");
  const year = parseInt(yearStr);
  const month = parseInt(monthStr);

  if (view === "monthly") {
    const totalTrades = data.days.reduce((s, d) => s + d.tradeCount, 0);
    const totalWins = data.days.reduce((s, d) => s + d.winCount, 0);
    const netPnl = data.days.reduce((s, d) => s + parseFloat(d.netPnlUsd), 0);
    const totalFees = data.days.reduce((s, d) => s + parseFloat(d.totalFeesUsd), 0);
    const winRate = totalTrades > 0 ? ((totalWins / totalTrades) * 100).toFixed(1) : "0";

    return (
      <div
        className="rounded-xl border p-6 space-y-4"
        style={{ backgroundColor: getPnlBg(netPnl) }}
      >
        <h3 className="text-lg font-semibold">
          {new Date(year, month - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Net PNL</p>
            <p className={cn("text-2xl font-bold tabular-nums", getPnlColor(netPnl))}>
              {netPnl > 0 ? "+" : ""}{formatUSD(String(netPnl))}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Trades</p>
            <p className="text-2xl font-bold">{totalTrades}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Win Rate</p>
            <p className="text-2xl font-bold">{winRate}%</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Fees</p>
            <p className="text-2xl font-bold text-muted-foreground">{formatUSD(String(totalFees))}</p>
          </div>
        </div>
      </div>
    );
  }

  if (view === "weekly") {
    const weeks = buildWeeklySummaries(year, month, data.days);

    return (
      <div className="space-y-2">
        {weeks.map((week) => {
          const winRate = week.tradeCount > 0
            ? ((week.winCount / week.tradeCount) * 100).toFixed(1)
            : "0";

          return (
            <div
              key={week.weekLabel}
              className="rounded-lg border p-4 flex items-center justify-between gap-4"
              style={{ backgroundColor: getPnlBg(week.netPnlUsd) }}
            >
              <div className="min-w-0">
                <p className="font-medium">{week.weekLabel}</p>
                <p className="text-xs text-muted-foreground">{week.dateRange}</p>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Trades</p>
                  <p className="font-medium">{week.tradeCount}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Win Rate</p>
                  <p className="font-medium">{winRate}%</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Fees</p>
                  <p className="font-medium text-muted-foreground">{formatUSD(String(week.totalFeesUsd))}</p>
                </div>
                <div className="text-right min-w-[100px]">
                  <p className="text-xs text-muted-foreground">Net PNL</p>
                  <p className={cn("text-lg font-bold tabular-nums", getPnlColor(week.netPnlUsd))}>
                    {week.netPnlUsd > 0 ? "+" : ""}{formatUSD(String(week.netPnlUsd))}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Daily view (default)
  const grid = buildMonthGrid(year, month, data.days);

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="text-center text-xs font-medium text-muted-foreground py-2"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {grid.map((day, i) =>
          day ? (
            <CalendarDayCell
              key={day.date}
              day={day}
              onClick={() => onDayClick(day.date)}
            />
          ) : (
            <div key={`empty-${i}`} className="h-24" />
          )
        )}
      </div>
    </div>
  );
}
