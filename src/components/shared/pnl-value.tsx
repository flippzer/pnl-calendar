import { cn } from "@/lib/utils";
import { formatSOL, formatUSD } from "@/lib/utils/format";

interface PnlValueProps {
  value: string;
  currency?: "SOL" | "USD";
  size?: "sm" | "md" | "lg";
  showSign?: boolean;
}

const sizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-xl font-semibold",
} as const;

export function PnlValue({
  value,
  currency = "SOL",
  size = "md",
  showSign = false,
}: PnlValueProps) {
  const num = parseFloat(value);
  const isPositive = num > 0;
  const isNegative = num < 0;

  const formatted =
    currency === "SOL" ? formatSOL(value) : formatUSD(value);

  const sign = showSign && isPositive ? "+" : "";

  return (
    <span
      className={cn(
        sizeClasses[size],
        "tabular-nums",
        isPositive && "text-[var(--color-pnl-positive)]",
        isNegative && "text-[var(--color-pnl-negative)]",
        !isPositive && !isNegative && "text-[var(--color-pnl-zero)]"
      )}
    >
      {sign}
      {formatted}
      {currency === "SOL" && " SOL"}
    </span>
  );
}
