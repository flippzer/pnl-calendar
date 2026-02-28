"use client";

import { useState } from "react";
import { CalendarControls } from "@/components/calendar/calendar-controls";
import { PnlCalendar } from "@/components/calendar/pnl-calendar";
import { DayDetailModal } from "@/components/calendar/day-detail-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useCalendarData } from "@/lib/hooks/use-pnl";
import { useTrades } from "@/lib/hooks/use-trades";
import { format } from "date-fns";

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(() => format(new Date(), "yyyy-MM"));
  const [view, setView] = useState("daily");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const { data: calendar, isLoading, error } = useCalendarData(currentMonth);

  const { data: dayTradesData } = useTrades(
    selectedDay
      ? {
          startDate: `${selectedDay}T00:00:00.000Z`,
          endDate: `${selectedDay}T23:59:59.999Z`,
          limit: 200,
          sortBy: "blockTime",
          sortOrder: "asc",
        }
      : undefined
  );

  function handleDayClick(date: string) {
    const day = calendar?.days.find((d) => d.date === date);
    if (!day || day.tradeCount === 0) return;
    setSelectedDay(date);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">PNL Calendar</h1>

      <CalendarControls
        currentMonth={currentMonth}
        onMonthChange={setCurrentMonth}
        view={view}
        onViewChange={setView}
      />

      {isLoading ? (
        <Skeleton className="h-[500px] rounded-xl" />
      ) : error ? (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center text-destructive">
          Failed to load calendar data. Please try again.
        </div>
      ) : (
        calendar && <PnlCalendar data={calendar} view={view} onDayClick={handleDayClick} />
      )}

      <DayDetailModal
        date={selectedDay ?? ""}
        trades={dayTradesData?.items ?? []}
        open={selectedDay !== null}
        onClose={() => setSelectedDay(null)}
      />
    </div>
  );
}
