import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const terminalColors: Record<string, string> = {
  axiom: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  bloom: "bg-pink-500/15 text-pink-400 border-pink-500/20",
  bullx: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  padre: "bg-orange-500/15 text-orange-400 border-orange-500/20",
  photon: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
};

const defaultColor = "bg-muted text-muted-foreground border-border";

interface TerminalBadgeProps {
  slug: string | null;
  name: string | null;
  className?: string;
}

export function TerminalBadge({ slug, name, className }: TerminalBadgeProps) {
  const colorClass = slug ? (terminalColors[slug] ?? defaultColor) : defaultColor;

  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5", colorClass, className)}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          slug === "axiom" && "bg-blue-400",
          slug === "bloom" && "bg-pink-400",
          slug === "bullx" && "bg-purple-400",
          slug === "padre" && "bg-orange-400",
          slug === "photon" && "bg-emerald-400",
          (!slug || !terminalColors[slug]) && "bg-muted-foreground"
        )}
      />
      {name ?? "Unknown"}
    </Badge>
  );
}
