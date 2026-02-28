import type { ParsedTransactionWithMeta } from "@solana/web3.js";
import Decimal from "decimal.js";
import type { ParsedSwap } from "@/types";
import type { EnhancedTransaction } from "./helius";
import {
  NATIVE_SOL_MINT,
  LAMPORTS_PER_SOL,
  COMPUTE_BUDGET_PROGRAM_ID,
} from "./constants";

// ─── Helpers ─────────────────────────────────────────────────────

/**
 * Check if a transaction includes transfers to any of the given recipients.
 */
export function hasTransferToRecipients(
  tx: ParsedTransactionWithMeta,
  recipients: string[]
): boolean {
  if (recipients.length === 0 || !tx.meta) return false;

  const recipientSet = new Set(recipients);

  // Check inner instructions for SOL transfers
  const innerInstructions = tx.meta.innerInstructions ?? [];
  for (const inner of innerInstructions) {
    for (const ix of inner.instructions) {
      if ("parsed" in ix && ix.parsed?.type === "transfer") {
        const dest = ix.parsed.info?.destination as string | undefined;
        if (dest && recipientSet.has(dest)) return true;
      }
    }
  }

  // Check top-level instructions
  for (const ix of tx.transaction.message.instructions) {
    if ("parsed" in ix && ix.parsed?.type === "transfer") {
      const dest = ix.parsed.info?.destination as string | undefined;
      if (dest && recipientSet.has(dest)) return true;
    }
  }

  return false;
}

/**
 * Sum SOL transferred to specific recipients (returns SOL, not lamports).
 */
export function sumTransfersToRecipients(
  tx: ParsedTransactionWithMeta,
  recipients: string[]
): string {
  if (recipients.length === 0 || !tx.meta) return "0";

  const recipientSet = new Set(recipients);
  let totalLamports = new Decimal(0);

  const allInstructions = [
    ...tx.transaction.message.instructions,
    ...(tx.meta.innerInstructions ?? []).flatMap((i) => i.instructions),
  ];

  for (const ix of allInstructions) {
    if ("parsed" in ix && ix.parsed?.type === "transfer") {
      const dest = ix.parsed.info?.destination as string | undefined;
      const lamports = ix.parsed.info?.lamports as number | undefined;
      if (dest && recipientSet.has(dest) && lamports) {
        totalLamports = totalLamports.plus(lamports);
      }
    }
  }

  return totalLamports.div(LAMPORTS_PER_SOL).toFixed();
}

/**
 * Extract priority fee from ComputeBudget SetComputeUnitPrice instruction.
 * Returns fee in SOL.
 */
export function extractPriorityFee(tx: ParsedTransactionWithMeta): string {
  if (!tx.meta) return "0";

  // Priority fee is the difference between total fee and base fee (5000 lamports per signature)
  const totalFee = new Decimal(tx.meta.fee);
  const signatureCount = tx.transaction.signatures.length;
  const baseFee = new Decimal(5000).times(signatureCount);

  // Check if ComputeBudget program was invoked
  const hasComputeBudget = tx.transaction.message.instructions.some(
    (ix) =>
      "programId" in ix &&
      ix.programId.toBase58() === COMPUTE_BUDGET_PROGRAM_ID
  );

  if (!hasComputeBudget) return "0";

  const priorityLamports = Decimal.max(totalFee.minus(baseFee), 0);
  return priorityLamports.div(LAMPORTS_PER_SOL).toFixed();
}

// ─── Standard RPC Parser ─────────────────────────────────────────

/**
 * Parse a standard Solana ParsedTransactionWithMeta into a ParsedSwap.
 * Returns null if the transaction is not a swap.
 */
export function parseSwapTransaction(
  tx: ParsedTransactionWithMeta,
  walletAddress: string
): ParsedSwap | null {
  if (!tx.meta || tx.meta.err) return null;

  const preBalances = tx.meta.preBalances;
  const postBalances = tx.meta.postBalances;
  const accountKeys = tx.transaction.message.accountKeys;

  // Find wallet index in account keys
  const walletIndex = accountKeys.findIndex(
    (key) => key.pubkey.toBase58() === walletAddress
  );
  if (walletIndex === -1) return null;

  // Calculate SOL balance change for wallet (excluding fee)
  const solChangeLamports = new Decimal(postBalances[walletIndex]).minus(
    preBalances[walletIndex]
  );
  const fee = new Decimal(tx.meta.fee);
  // Add fee back to get the actual swap amount (fee is deducted from SOL balance)
  const solSwapLamports = solChangeLamports.plus(fee);

  // Find token balance changes for the wallet
  const preTokenBalances = tx.meta.preTokenBalances ?? [];
  const postTokenBalances = tx.meta.postTokenBalances ?? [];

  // Build a map of token changes: mint → { pre, post, decimals }
  const tokenChanges = new Map<
    string,
    { pre: Decimal; post: Decimal; decimals: number }
  >();

  for (const tb of preTokenBalances) {
    if (tb.owner === walletAddress && tb.mint !== NATIVE_SOL_MINT) {
      tokenChanges.set(tb.mint, {
        pre: new Decimal(tb.uiTokenAmount.uiAmountString ?? "0"),
        post: new Decimal(0),
        decimals: tb.uiTokenAmount.decimals,
      });
    }
  }

  for (const tb of postTokenBalances) {
    if (tb.owner === walletAddress && tb.mint !== NATIVE_SOL_MINT) {
      const existing = tokenChanges.get(tb.mint);
      if (existing) {
        existing.post = new Decimal(
          tb.uiTokenAmount.uiAmountString ?? "0"
        );
      } else {
        tokenChanges.set(tb.mint, {
          pre: new Decimal(0),
          post: new Decimal(tb.uiTokenAmount.uiAmountString ?? "0"),
          decimals: tb.uiTokenAmount.decimals,
        });
      }
    }
  }

  // Find the token with non-zero change
  let tokenMint: string | null = null;
  let tokenDelta = new Decimal(0);
  let tokenDecimals = 0;

  for (const [mint, change] of tokenChanges) {
    const delta = change.post.minus(change.pre);
    if (!delta.isZero()) {
      tokenMint = mint;
      tokenDelta = delta;
      tokenDecimals = change.decimals;
      break;
    }
  }

  // Must have both SOL and token changes to be a swap
  if (!tokenMint || tokenDelta.isZero() || solSwapLamports.isZero()) {
    return null;
  }

  // Determine direction
  // Buy: SOL goes out (negative), token comes in (positive)
  // Sell: token goes out (negative), SOL comes in (positive)
  const direction: "buy" | "sell" =
    tokenDelta.isPositive() && solSwapLamports.isNegative() ? "buy" : "sell";

  const solAmount = solSwapLamports.abs().div(LAMPORTS_PER_SOL);
  const tokenAmount = tokenDelta.abs();
  const gasFee = fee.div(LAMPORTS_PER_SOL);
  const priorityFee = extractPriorityFee(tx);

  return {
    txSignature: tx.transaction.signatures[0],
    blockTime: tx.blockTime ?? 0,
    slot: tx.slot,
    signer: walletAddress,
    direction,
    tokenMintAddress: tokenMint,
    tokenSymbol: null, // Resolved later via token metadata
    tokenDecimals,
    tokenAmount: tokenAmount.toFixed(),
    solAmount: solAmount.toFixed(),
    gasFeeSol: gasFee.toFixed(),
    priorityFeeSol: priorityFee,
    platformFeeSol: "0", // Filled by terminal adapter
    platformFeePercent: null,
    terminalSlug: null, // Filled by terminal adapter
  };
}

// ─── Helius Enhanced Parser ──────────────────────────────────────

/**
 * Parse a Helius EnhancedTransaction into a ParsedSwap.
 * Returns null if the transaction is not a swap.
 */
export function parseEnhancedSwap(
  tx: EnhancedTransaction,
  walletAddress: string
): ParsedSwap | null {
  if (tx.type !== "SWAP") return null;

  // Find the wallet's account data for balance changes
  const walletAccount = tx.accountData.find(
    (a) => a.account === walletAddress
  );
  if (!walletAccount) return null;

  // Get SOL balance change (in lamports)
  const solChangeLamports = new Decimal(walletAccount.nativeBalanceChange);
  // Add fee back to isolate the swap's SOL movement
  const solSwapLamports = solChangeLamports.plus(tx.fee);

  // Find token balance changes for the wallet
  const tokenChange = walletAccount.tokenBalanceChanges.find(
    (t) => t.mint !== NATIVE_SOL_MINT
  );

  if (!tokenChange || solSwapLamports.isZero()) return null;

  const tokenAmountRaw = new Decimal(tokenChange.rawTokenAmount.tokenAmount);
  const decimals = tokenChange.rawTokenAmount.decimals;
  const tokenAmount = tokenAmountRaw.div(new Decimal(10).pow(decimals));

  if (tokenAmount.isZero()) return null;

  const direction: "buy" | "sell" =
    tokenAmount.isPositive() && solSwapLamports.isNegative() ? "buy" : "sell";

  const solAmount = solSwapLamports.abs().div(LAMPORTS_PER_SOL);
  const gasFee = new Decimal(tx.fee).div(LAMPORTS_PER_SOL);

  return {
    txSignature: tx.signature,
    blockTime: tx.timestamp,
    slot: 0, // Not available in enhanced API
    signer: walletAddress,
    direction,
    tokenMintAddress: tokenChange.mint,
    tokenSymbol: null,
    tokenDecimals: decimals,
    tokenAmount: tokenAmount.abs().toFixed(),
    solAmount: solAmount.toFixed(),
    gasFeeSol: gasFee.toFixed(),
    priorityFeeSol: "0", // Not easily extractable from enhanced format
    platformFeeSol: "0",
    platformFeePercent: null,
    terminalSlug: null,
  };
}
