export const PNL_COLORS = {
  positive: "#22c55e", // green-500
  negative: "#ef4444", // red-500
  neutral: "#6b7280", // gray-500
} as const;

export const LIMITS = {
  MAX_WALLETS_PER_USER: 20,
  MAX_TRADES_PER_PAGE: 200,
  DEFAULT_TRADES_PER_PAGE: 50,
  PRICE_CACHE_TTL_SECONDS: 300,
  SYNC_BATCH_SIZE: 50,
} as const;

export const TERMINAL_DEFAULTS = {
  axiom: { displayName: "Axiom", feePercent: 1.0 },
  bloom: { displayName: "Bloom", feePercent: 1.0 },
  padre: { displayName: "Terminal by Padre", feePercent: 1.0 },
  unknown: { displayName: "Unknown / Direct", feePercent: 0 },
} as const;
