import { z } from "zod";

export const addTerminalSchema = z.object({
  slug: z.string().min(1),
  displayName: z.string().min(1),
  feePercent: z.number().min(0).max(100),
  programIds: z.array(z.string()).optional(),
  feeRecipients: z.array(z.string()).optional(),
});

export const updateTerminalSchema = z.object({
  displayName: z.string().min(1).optional(),
  feePercent: z.number().min(0).max(100).optional(),
  feeDescription: z.string().optional(),
  isActive: z.boolean().optional(),
  programIds: z.array(z.string()).optional(),
  feeRecipients: z.array(z.string()).optional(),
});

export const terminalIdParamSchema = z.object({
  terminalId: z.string().uuid(),
});

export type AddTerminalInput = z.infer<typeof addTerminalSchema>;
export type UpdateTerminalInput = z.infer<typeof updateTerminalSchema>;
export type TerminalIdParam = z.infer<typeof terminalIdParamSchema>;
