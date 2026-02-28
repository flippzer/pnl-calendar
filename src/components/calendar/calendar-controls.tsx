"use client";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarControlsProps {
  currentMonth: string;
  onMonthChange: (month: string) => void;
  view: string;
  onViewChange: (view: string) => void;
}

function formatMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  const date = new Date(parseInt(year), parseInt(m) - 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-");
  const date = new Date(parseInt(year), parseInt(m) - 1 + delta);
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${mo}`;
}

export function CalendarControls({
  currentMonth,
  onMonthChange,
  view,
  onViewChange,
}: CalendarControlsProps) {
  const now = new Date();
  const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const isCurrentMonth = currentMonth >= currentYearMonth;

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => onMonthChange(shiftMonth(currentMonth, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="min-w-[180px] text-center text-lg font-semibold">
          {formatMonthLabel(currentMonth)}
        </h2>
        <Button
          variant="outline"
          size="icon"
          disabled={isCurrentMonth}
          onClick={() => onMonthChange(shiftMonth(currentMonth, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <Tabs value={view} onValueChange={onViewChange}>
        <TabsList>
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}
