import { cn } from "@/lib/utils";
import { formatUSD } from "@/lib/utils/format";

interface UsdAmountProps {
  amount: string;
  decimals?: number;
  showSign?: boolean;
  className?: string;
}

export function UsdAmount({
  amount,
  decimals = 2,
  showSign = false,
  className,
}: UsdAmountProps) {
  const num = parseFloat(amount);
  const sign = showSign && num > 0 ? "+" : "";

  return (
    <span className={cn("tabular-nums", className)}>
      {sign}
      {formatUSD(amount, decimals)}
    </span>
  );
}
