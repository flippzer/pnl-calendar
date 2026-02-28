import { eq, and, count, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { terminalConfigs, trades } from "@/lib/db/schema";
import type { TerminalConfig } from "@/types";
import type { TerminalAdapter } from "@/lib/adapters/types";
import type {
  AddTerminalInput,
  UpdateTerminalInput,
} from "@/lib/validators/terminal.schema";
import { NotFoundError, ConflictError } from "@/lib/utils/errors";
import type { ParsedTransactionWithMeta } from "@solana/web3.js";
import { sumTransfersToRecipients, hasTransferToRecipients } from "@/lib/solana/parser";

function mapRow(row: {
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
}): TerminalConfig {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.displayName,
    feePercent: row.feePercent,
    feeDescription: row.feeDescription,
    iconUrl: row.iconUrl,
    isActive: row.isActive,
    programIds: row.programIds,
    feeRecipients: row.feeRecipients,
    tradeCount: row.tradeCount,
    totalFeesCollected: row.totalFeesCollected,
  };
}

export async function getTerminalConfigs(
  userId: string
): Promise<TerminalConfig[]> {
  const rows = await db
    .select({
      id: terminalConfigs.id,
      slug: terminalConfigs.slug,
      displayName: terminalConfigs.displayName,
      feePercent: terminalConfigs.feePercent,
      feeDescription: terminalConfigs.feeDescription,
      iconUrl: terminalConfigs.iconUrl,
      isActive: terminalConfigs.isActive,
      programIds: terminalConfigs.programIds,
      feeRecipients: terminalConfigs.feeRecipients,
      tradeCount: sql<number>`cast(count(${trades.id}) as int)`,
      totalFeesCollected: sql<string>`coalesce(sum(${trades.platformFeeSol}), '0')`,
    })
    .from(terminalConfigs)
    .leftJoin(trades, eq(trades.terminalConfigId, terminalConfigs.id))
    .where(eq(terminalConfigs.userId, userId))
    .groupBy(terminalConfigs.id);

  return rows.map(mapRow);
}

export async function getTerminalConfigById(
  userId: string,
  terminalId: string
): Promise<TerminalConfig> {
  const rows = await db
    .select({
      id: terminalConfigs.id,
      slug: terminalConfigs.slug,
      displayName: terminalConfigs.displayName,
      feePercent: terminalConfigs.feePercent,
      feeDescription: terminalConfigs.feeDescription,
      iconUrl: terminalConfigs.iconUrl,
      isActive: terminalConfigs.isActive,
      programIds: terminalConfigs.programIds,
      feeRecipients: terminalConfigs.feeRecipients,
      tradeCount: sql<number>`cast(count(${trades.id}) as int)`,
      totalFeesCollected: sql<string>`coalesce(sum(${trades.platformFeeSol}), '0')`,
    })
    .from(terminalConfigs)
    .leftJoin(trades, eq(trades.terminalConfigId, terminalConfigs.id))
    .where(
      and(eq(terminalConfigs.userId, userId), eq(terminalConfigs.id, terminalId))
    )
    .groupBy(terminalConfigs.id);

  const row = rows[0];
  if (!row) throw new NotFoundError("TerminalConfig", terminalId);
  return mapRow(row);
}

export async function addTerminalConfig(
  userId: string,
  data: AddTerminalInput
): Promise<TerminalConfig> {
  // Check uniqueness by slug
  const existing = await db
    .select({ id: terminalConfigs.id })
    .from(terminalConfigs)
    .where(
      and(eq(terminalConfigs.userId, userId), eq(terminalConfigs.slug, data.slug))
    );

  if (existing.length > 0) {
    throw new ConflictError(`Terminal config with slug '${data.slug}' already exists`);
  }

  const [inserted] = await db
    .insert(terminalConfigs)
    .values({
      userId,
      slug: data.slug,
      displayName: data.displayName,
      feePercent: data.feePercent.toString(),
      programIds: data.programIds ?? null,
      feeRecipients: data.feeRecipients ?? null,
    })
    .returning();

  return {
    id: inserted.id,
    slug: inserted.slug,
    displayName: inserted.displayName,
    feePercent: inserted.feePercent,
    feeDescription: inserted.feeDescription,
    iconUrl: inserted.iconUrl,
    isActive: inserted.isActive,
    programIds: inserted.programIds,
    feeRecipients: inserted.feeRecipients,
    tradeCount: 0,
    totalFeesCollected: "0",
  };
}

export async function updateTerminalConfig(
  userId: string,
  terminalId: string,
  data: UpdateTerminalInput
): Promise<TerminalConfig> {
  const [updated] = await db
    .update(terminalConfigs)
    .set({
      ...(data.displayName !== undefined && { displayName: data.displayName }),
      ...(data.feePercent !== undefined && {
        feePercent: data.feePercent.toString(),
      }),
      ...(data.feeDescription !== undefined && {
        feeDescription: data.feeDescription,
      }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.programIds !== undefined && { programIds: data.programIds }),
      ...(data.feeRecipients !== undefined && {
        feeRecipients: data.feeRecipients,
      }),
      updatedAt: new Date(),
    })
    .where(
      and(eq(terminalConfigs.userId, userId), eq(terminalConfigs.id, terminalId))
    )
    .returning();

  if (!updated) throw new NotFoundError("TerminalConfig", terminalId);

  return getTerminalConfigById(userId, terminalId);
}

export async function deleteTerminalConfig(
  userId: string,
  terminalId: string
): Promise<void> {
  const [deleted] = await db
    .delete(terminalConfigs)
    .where(
      and(eq(terminalConfigs.userId, userId), eq(terminalConfigs.id, terminalId))
    )
    .returning({ id: terminalConfigs.id });

  if (!deleted) throw new NotFoundError("TerminalConfig", terminalId);
}

const DEFAULT_TERMINALS = [
  { slug: "axiom", displayName: "Axiom", feePercent: "1" },
  { slug: "bloom", displayName: "Bloom", feePercent: "1" },
  { slug: "padre", displayName: "Padre", feePercent: "1" },
  { slug: "unknown", displayName: "Unknown / Direct", feePercent: "0" },
];

export async function seedDefaultTerminals(userId: string): Promise<void> {
  for (const terminal of DEFAULT_TERMINALS) {
    const existing = await db
      .select({ id: terminalConfigs.id })
      .from(terminalConfigs)
      .where(
        and(
          eq(terminalConfigs.userId, userId),
          eq(terminalConfigs.slug, terminal.slug)
        )
      );

    if (existing.length === 0) {
      await db.insert(terminalConfigs).values({
        userId,
        slug: terminal.slug,
        displayName: terminal.displayName,
        feePercent: terminal.feePercent,
      });
    }
  }
}

export async function getTerminalAdaptersForUser(
  userId: string
): Promise<TerminalAdapter[]> {
  const configs = await db
    .select()
    .from(terminalConfigs)
    .where(and(eq(terminalConfigs.userId, userId), eq(terminalConfigs.isActive, true)));

  return configs.map((config) => ({
    slug: config.slug,
    displayName: config.displayName,
    defaultFeePercent: parseFloat(config.feePercent),
    programIds: config.programIds ?? [],
    feeRecipients: config.feeRecipients ?? [],
    detect(tx: ParsedTransactionWithMeta): boolean {
      const recipients = config.feeRecipients ?? [];
      if (recipients.length === 0) return false;
      return hasTransferToRecipients(tx, recipients);
    },
    extractPlatformFee(tx: ParsedTransactionWithMeta): string {
      const recipients = config.feeRecipients ?? [];
      if (recipients.length === 0) return "0";
      return sumTransfersToRecipients(tx, recipients);
    },
  }));
}
