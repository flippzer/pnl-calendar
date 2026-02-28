import { z } from "zod";

const yearMonthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const calendarQuerySchema = z.object({
  month: z.string().regex(yearMonthRegex, "Must be YYYY-MM format"),
  walletId: z.string().uuid().optional(),
  terminalSlug: z.string().optional(),
});

export const summaryQuerySchema = z.object({
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  walletId: z.string().uuid().optional(),
  terminalSlug: z.string().optional(),
});

export const breakdownQuerySchema = z.object({
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  walletId: z.string().uuid().optional(),
});

export type CalendarQuery = z.infer<typeof calendarQuerySchema>;
export type SummaryQuery = z.infer<typeof summaryQuerySchema>;
export type BreakdownQuery = z.infer<typeof breakdownQuerySchema>;
