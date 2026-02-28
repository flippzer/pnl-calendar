import { cn } from "@/lib/utils";
import { formatSOL } from "@/lib/utils/format";

interface SolAmountProps {
  amount: string;
  decimals?: number;
  showSymbol?: boolean;
  className?: string;
}

export function SolAmount({
  amount,
  decimals = 4,
  showSymbol = true,
  className,
}: SolAmountProps) {
  return (
    <span className={cn("tabular-nums", className)}>
      {formatSOL(amount, decimals)}
      {showSymbol && " SOL"}
    </span>
  );
}
