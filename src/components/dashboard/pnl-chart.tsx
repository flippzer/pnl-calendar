"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PNL_COLORS } from "@/lib/utils/constants";
import { formatUSD } from "@/lib/utils/format";
import type { CalendarDay } from "@/types";

interface PnlChartProps {
  days: CalendarDay[];
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { date: string; netPnlUsd: number; tradeCount: number } }>;
}) {
  if (!active || !payload?.[0]) return null;
  const data = payload[0].payload;
  return (
    <div className="rounded-lg border bg-card p-3 shadow-md">
      <p className="text-sm font-medium">{data.date}</p>
      <p
        className="text-sm font-semibold tabular-nums"
        style={{ color: data.netPnlUsd >= 0 ? PNL_COLORS.positive : PNL_COLORS.negative }}
      >
        {data.netPnlUsd >= 0 ? "+" : ""}
        {formatUSD(String(data.netPnlUsd))}
      </p>
      <p className="text-xs text-muted-foreground">{data.tradeCount} trades</p>
    </div>
  );
}

export function PnlChart({ days }: PnlChartProps) {
  const chartData = days.map((d) => ({
    date: d.date,
    netPnlUsd: parseFloat(d.netPnlUsd),
    tradeCount: d.tradeCount,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily PNL</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
              <defs>
                <linearGradient id="pnlGradientPos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={PNL_COLORS.positive} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={PNL_COLORS.positive} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pnlGradientNeg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={PNL_COLORS.negative} stopOpacity={0} />
                  <stop offset="100%" stopColor={PNL_COLORS.negative} stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v: string) => v.slice(5)}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v: number) => `$${v}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="netPnlUsd"
                stroke={PNL_COLORS.positive}
                fill="url(#pnlGradientPos)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
