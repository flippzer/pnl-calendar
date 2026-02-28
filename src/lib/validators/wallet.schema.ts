import { z } from "zod";

const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export const addWalletSchema = z.object({
  address: z
    .string()
    .min(32)
    .max(44)
    .regex(base58Regex, "Invalid Solana address"),
  label: z.string().max(50).optional(),
});

export const updateWalletSchema = z.object({
  label: z.string().max(50).optional(),
  isActive: z.boolean().optional(),
});

export const walletIdParamSchema = z.object({
  walletId: z.string().uuid(),
});

export const syncWalletSchema = z.object({
  fullResync: z.boolean().optional(),
});

export type AddWalletInput = z.infer<typeof addWalletSchema>;
export type UpdateWalletInput = z.infer<typeof updateWalletSchema>;
export type WalletIdParam = z.infer<typeof walletIdParamSchema>;
export type SyncWalletInput = z.infer<typeof syncWalletSchema>;
