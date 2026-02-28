"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { truncateAddress } from "@/lib/utils/format";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface WalletAddressProps {
  address: string;
  chars?: number;
  className?: string;
}

export function WalletAddress({
  address,
  chars = 4,
  className,
}: WalletAddressProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={handleCopy}
          className={cn(
            "inline-flex items-center gap-1.5 font-mono text-sm text-muted-foreground hover:text-foreground transition-colors",
            className
          )}
        >
          <span>{truncateAddress(address, chars)}</span>
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[var(--color-pnl-positive)]" />
          ) : (
            <Copy className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <p className="font-mono text-xs">{address}</p>
        <p className="text-xs text-muted-foreground">Click to copy</p>
      </TooltipContent>
    </Tooltip>
  );
}
