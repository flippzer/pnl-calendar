import type { ParsedTransactionWithMeta } from "@solana/web3.js";

export interface TerminalAdapter {
  slug: string;
  displayName: string;
  defaultFeePercent: number;
  programIds: string[];
  feeRecipients: string[];
  detect(tx: ParsedTransactionWithMeta): boolean;
  extractPlatformFee(tx: ParsedTransactionWithMeta): string;
}
