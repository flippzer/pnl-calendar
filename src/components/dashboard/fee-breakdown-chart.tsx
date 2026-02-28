"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSOL } from "@/lib/utils/format";
import type { TerminalFeeBreakdownItem } from "@/types";

interface FeeBreakdownChartProps {
  breakdown: TerminalFeeBreakdownItem[];
}

const COLORS = ["#3b82f6", "#a855f7", "#f97316", "#6b7280"];

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { terminalName: string; value: number; totalPlatformFeeSol: string } }>;
}) {
  if (!active || !payload?.[0]) return null;
  const data = payload[0].payload;
  return (
    <div className="rounded-lg border bg-card p-3 shadow-md">
      <p className="text-sm font-medium">{data.terminalName}</p>
      <p className="text-sm tabular-nums">{formatSOL(data.totalPlatformFeeSol)} SOL</p>
    </div>
  );
}

export function FeeBreakdownChart({ breakdown }: FeeBreakdownChartProps) {
  const data = breakdown.map((item) => ({
    ...item,
    name: item.terminalName,
    value: parseFloat(item.totalPlatformFeeSol),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fees by Terminal</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
              >
                {data.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value: string) => (
                  <span className="text-sm text-foreground">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
