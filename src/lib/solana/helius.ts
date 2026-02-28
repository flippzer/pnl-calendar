import {
  Connection,
  type ConfirmedSignatureInfo,
  type ParsedTransactionWithMeta,
} from "@solana/web3.js";
import { getEnv } from "@/config/env";

// ─── Helius Enhanced Transaction Types ───────────────────────────

export interface EnhancedTokenTransfer {
  fromUserAccount: string;
  toUserAccount: string;
  mint: string;
  tokenAmount: number;
  tokenStandard: string;
}

export interface EnhancedNativeTransfer {
  fromUserAccount: string;
  toUserAccount: string;
  amount: number; // in lamports
}

export interface EnhancedTokenBalanceChange {
  mint: string;
  rawTokenAmount: { tokenAmount: string; decimals: number };
  userAccount: string;
}

export interface EnhancedAccountData {
  account: string;
  nativeBalanceChange: number;
  tokenBalanceChanges: EnhancedTokenBalanceChange[];
}

export interface EnhancedTransaction {
  signature: string;
  type: string; // "SWAP", "TRANSFER", etc.
  source: string; // "JUPITER", "RAYDIUM", etc.
  fee: number; // in lamports
  timestamp: number;
  tokenTransfers: EnhancedTokenTransfer[];
  nativeTransfers: EnhancedNativeTransfer[];
  accountData: EnhancedAccountData[];
}

// ─── Rate Limiting ───────────────────────────────────────────────

const RATE_LIMIT_DELAY_MS = 20;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Connection ──────────────────────────────────────────────────

let cachedConnection: Connection | null = null;

export function getHeliusRpcUrl(): string {
  const env = getEnv();
  if (env.HELIUS_RPC_URL) return env.HELIUS_RPC_URL;
  return `https://mainnet.helius-rpc.com/?api-key=${env.HELIUS_API_KEY}`;
}

function getConnection(): Connection {
  if (!cachedConnection) {
    cachedConnection = new Connection(getHeliusRpcUrl(), "confirmed");
  }
  return cachedConnection;
}

// ─── Standard RPC Methods ────────────────────────────────────────

export async function getSignaturesForAddress(
  address: string,
  options?: { before?: string; until?: string; limit?: number }
): Promise<ConfirmedSignatureInfo[]> {
  await delay(RATE_LIMIT_DELAY_MS);
  const connection = getConnection();
  return connection.getSignaturesForAddress(
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    new (require("@solana/web3.js").PublicKey)(address),
    {
      before: options?.before,
      until: options?.until,
      limit: options?.limit,
    }
  );
}

export async function getParsedTransaction(
  signature: string
): Promise<ParsedTransactionWithMeta | null> {
  await delay(RATE_LIMIT_DELAY_MS);
  const connection = getConnection();
  return connection.getParsedTransaction(signature, {
    maxSupportedTransactionVersion: 0,
  });
}

export async function getParsedTransactions(
  signatures: string[]
): Promise<(ParsedTransactionWithMeta | null)[]> {
  await delay(RATE_LIMIT_DELAY_MS);
  const connection = getConnection();
  return connection.getParsedTransactions(signatures, {
    maxSupportedTransactionVersion: 0,
  });
}

// ─── Helius Enhanced API ─────────────────────────────────────────

export async function getEnhancedTransaction(
  signature: string
): Promise<EnhancedTransaction | null> {
  await delay(RATE_LIMIT_DELAY_MS);
  const env = getEnv();
  const url = `https://api.helius.xyz/v0/transactions/?api-key=${env.HELIUS_API_KEY}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transactions: [signature] }),
  });

  if (!response.ok) {
    throw new Error(
      `Helius enhanced API error: ${response.status} ${response.statusText}`
    );
  }

  const data = (await response.json()) as EnhancedTransaction[];
  return data.length > 0 ? data[0] : null;
}
