import { z } from "zod";

export const tradeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  walletId: z.string().uuid().optional(),
  terminalSlug: z.string().optional(),
  tokenMint: z.string().optional(),
  direction: z.enum(["buy", "sell"]).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  sortBy: z
    .enum(["blockTime", "solAmount", "totalFeesUsd"])
    .default("blockTime"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const tradeIdParamSchema = z.object({
  tradeId: z.string().uuid(),
});

export type TradeQuery = z.infer<typeof tradeQuerySchema>;
export type TradeIdParam = z.infer<typeof tradeIdParamSchema>;
