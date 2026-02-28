import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.url().startsWith("postgres"),

  // NextAuth
  NEXTAUTH_URL: z.url().default("http://localhost:3000"),
  NEXTAUTH_SECRET: z.string().min(32),

  // Helius (Solana RPC)
  HELIUS_API_KEY: z.string().min(1),
  HELIUS_RPC_URL: z.url().optional(),

  // Price APIs
  JUPITER_PRICE_API_URL: z.url().default("https://api.jup.ag/price/v2"),
  DEXSCREENER_API_URL: z
    .url()
    .default("https://api.dexscreener.com/latest"),

  // App config
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  MAX_WALLETS_PER_USER: z.coerce.number().int().positive().default(10),
  SYNC_BATCH_SIZE: z.coerce.number().int().positive().default(50),
  PRICE_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),
});

export type Env = z.infer<typeof envSchema>;

/** Lazy validation — only validate when actually accessed at runtime.
 *  Prevents build-time failures when env vars aren't set. */
function getEnv(): Env {
  return envSchema.parse(process.env);
}

export { getEnv };
