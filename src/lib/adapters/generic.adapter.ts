import type { TerminalAdapter } from "./types";

export const genericAdapter: TerminalAdapter = {
  slug: "unknown",
  displayName: "Unknown / Direct",
  defaultFeePercent: 0,
  programIds: [],
  feeRecipients: [],

  detect(): boolean {
    return false;
  },

  extractPlatformFee(): string {
    return "0";
  },
};
