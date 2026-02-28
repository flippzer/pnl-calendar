import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TokenBadgeProps {
  symbol: string | null;
  className?: string;
}

export function TokenBadge({ symbol, className }: TokenBadgeProps) {
  return (
    <Badge variant="secondary" className={cn("gap-1.5 font-mono", className)}>
      <span className="h-4 w-4 rounded-full bg-muted-foreground/20 shrink-0" />
      {symbol ?? "Unknown"}
    </Badge>
  );
}
