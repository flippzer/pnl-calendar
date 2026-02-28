// ─── Terminal Detection ───────────────────────────────────────────

export interface TerminalIdentifier {
  slug: string;
  displayName: string;
  programIds: string[];
  feeRecipients: string[];
}

// ─── Parsed Swap (from on-chain data) ─────────────────────────────

export interface ParsedSwap {
  txSignature: string;
  blockTime: number;
  slot: number;
  signer: string;
  direction: "buy" | "sell";
  tokenMintAddress: string;
  tokenSymbol: string | null;
  tokenDecimals: number;
  tokenAmount: string;
  solAmount: string;
  gasFeeSol: string;
  priorityFeeSol: string;
  platformFeeSol: string;
  platformFeePercent: string | null;
  terminalSlug: string | null;
}

// ─── Fee Breakdown ────────────────────────────────────────────────

export interface FeeBreakdown {
  gasFeeSOL: string;
  gasFeeUSD: string;
  priorityFeeSOL: string;
  priorityFeeUSD: string;
  platformFeeSOL: string;
  platformFeeUSD: string;
  platformFeePercent: string;
  totalFeeSOL: string;
  totalFeeUSD: string;
}

export interface TerminalFeeConfig {
  slug: string;
  displayName: string;
  feePercent: number;
  programIds: string[];
  feeRecipients: string[];
}

// ─── Trade (API response) ─────────────────────────────────────────

export interface Trade {
  id: string;
  walletId: string;
  walletLabel: string | null;
  walletAddress: string;
  terminalSlug: string | null;
  terminalName: string | null;
  txSignature: string;
  blockTime: string;
  direction: "buy" | "sell";
  tokenMintAddress: string;
  tokenSymbol: string | null;
  tokenAmount: string;
  solAmount: string;
  pricePerTokenSol: string | null;
  pricePerTokenUsd: string | null;
  solPriceUsd: string | null;
  fees: FeeBreakdown;
  createdAt: string;
}

// ─── Calendar / PNL ───────────────────────────────────────────────

export interface CalendarDay {
  date: string;
  tradeCount: number;
  winCount: number;
  lossCount: number;
  grossPnlSol: string;
  grossPnlUsd: string;
  totalFeesSol: string;
  totalFeesUsd: string;
  netPnlSol: string;
  netPnlUsd: string;
  feeBreakdown: {
    gasSol: string;
    gasUsd: string;
    prioritySol: string;
    priorityUsd: string;
    platformSol: string;
    platformUsd: string;
  };
}

export interface CalendarResponse {
  period: "daily" | "weekly" | "monthly";
  startDate: string;
  endDate: string;
  days: CalendarDay[];
  summary: PnlSummary;
}

export interface TerminalFeeBreakdownItem {
  terminalSlug: string;
  terminalName: string;
  tradeCount: number;
  totalPlatformFeeSol: string;
  totalPlatformFeeUsd: string;
}

export interface PnlSummary {
  totalTrades: number;
  winRate: number;
  grossPnlSol: string;
  grossPnlUsd: string;
  totalFeesSol: string;
  totalFeesUsd: string;
  netPnlSol: string;
  netPnlUsd: string;
  feeBreakdownByTerminal: TerminalFeeBreakdownItem[];
  feeBreakdownTotals: {
    gasSol: string;
    gasUsd: string;
    prioritySol: string;
    priorityUsd: string;
    platformSol: string;
    platformUsd: string;
  };
  bestDay: { date: string; netPnlUsd: string } | null;
  worstDay: { date: string; netPnlUsd: string } | null;
}

// ─── Wallet (API) ─────────────────────────────────────────────────

export interface Wallet {
  id: string;
  address: string;
  label: string | null;
  isActive: boolean;
  syncStatus: "idle" | "syncing" | "completed" | "failed";
  syncError: string | null;
  lastSyncedAt: string | null;
  tradeCount: number;
  totalPnlSol: string;
  totalPnlUsd: string;
}

// ─── Terminal Config (API) ────────────────────────────────────────

export interface TerminalConfig {
  id: string;
  slug: string;
  displayName: string;
  feePercent: string;
  feeDescription: string | null;
  iconUrl: string | null;
  isActive: boolean;
  programIds: string[] | null;
  feeRecipients: string[] | null;
  tradeCount: number;
  totalFeesCollected: string;
}

// ─── Token Position (API) ─────────────────────────────────────────

export interface TokenPosition {
  tokenMintAddress: string;
  tokenSymbol: string | null;
  walletId: string;
  walletLabel: string | null;
  totalBought: string;
  totalSold: string;
  totalBuyCostSol: string;
  totalSellRevenueSol: string;
  totalFeesSol: string;
  totalFeesUsd: string;
  realizedPnlSol: string;
  realizedPnlUsd: string;
  remainingTokens: string;
  avgBuyPriceSol: string | null;
  lastTradeAt: string | null;
}

// ─── API Request/Response Wrappers ────────────────────────────────

export interface ApiResponse<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
