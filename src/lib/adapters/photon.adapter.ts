import type { ParsedTransactionWithMeta } from "@solana/web3.js";
import type { TerminalAdapter } from "./types";
import { KNOWN_FEE_RECIPIENTS } from "../solana/constants";
import {
  hasTransferToRecipients,
  sumTransfersToRecipients,
} from "../solana/parser";

export const photonAdapter: TerminalAdapter = {
  slug: "photon",
  displayName: "Photon",
  defaultFeePercent: 1.0,
  programIds: [],
  feeRecipients: KNOWN_FEE_RECIPIENTS.photon,

  detect(tx: ParsedTransactionWithMeta): boolean {
    return hasTransferToRecipients(tx, this.feeRecipients);
  },

  extractPlatformFee(tx: ParsedTransactionWithMeta): string {
    return sumTransfersToRecipients(tx, this.feeRecipients);
  },
};
