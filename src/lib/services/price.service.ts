import { eq, and, desc } from "drizzle-orm";
import Decimal from "decimal.js";
import { db } from "@/lib/db";
import { priceCache } from "@/lib/db/schema";
import { getEnv } from "@/config/env";

const NATIVE_SOL_MINT = "So11111111111111111111111111111111111111112";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
  fn: () => Promise<string | null>,
  retries = 2,
  delayMs = 3000
): Promise<string | null> {
  for (let i = 0; i <= retries; i++) {
    const result = await fn();
    if (result) return result;
    if (i < retries) await delay(delayMs);
  }
  return null;
}

export async function getCachedPrice(
  tokenMint: string
): Promise<{ priceUsd: string; priceSol: string } | null> {
  const env = getEnv();
  const ttlMs = env.PRICE_CACHE_TTL_SECONDS * 1000;
  const cutoff = new Date(Date.now() - ttlMs);

  const rows = await db
    .select({
      priceUsd: priceCache.priceUsd,
      priceSol: priceCache.priceSol,
      fetchedAt: priceCache.fetchedAt,
    })
    .from(priceCache)
    .where(eq(priceCache.tokenMintAddress, tokenMint))
    .orderBy(desc(priceCache.fetchedAt))
    .limit(1);

  const row = rows[0];
  if (!row || row.fetchedAt < cutoff) return null;

  return { priceUsd: row.priceUsd, priceSol: row.priceSol };
}

// Get any cached price regardless of TTL (for fallback)
async function getAnyCachedPrice(
  tokenMint: string
): Promise<string | null> {
  const rows = await db
    .select({ priceUsd: priceCache.priceUsd })
    .from(priceCache)
    .where(eq(priceCache.tokenMintAddress, tokenMint))
    .orderBy(desc(priceCache.fetchedAt))
    .limit(1);

  return rows[0]?.priceUsd ?? null;
}

export async function cachePrice(
  tokenMint: string,
  priceUsd: string,
  priceSol: string
): Promise<void> {
  await db.insert(priceCache).values({
    tokenMintAddress: tokenMint,
    priceUsd,
    priceSol,
  });
}

async function fetchJupiterPrice(
  mint: string
): Promise<string | null> {
  try {
    const env = getEnv();
    const url = `${env.JUPITER_PRICE_API_URL}?ids=${mint}`;

    const response = await fetch(url);
    if (!response.ok) return null;

    const data = (await response.json()) as {
      data: Record<string, { price: string } | undefined>;
    };

    return data.data[mint]?.price ?? null;
  } catch {
    return null;
  }
}

async function fetchDexScreenerPrice(
  mint: string
): Promise<string | null> {
  try {
    const env = getEnv();
    const url = `${env.DEXSCREENER_API_URL}/dex/tokens/${mint}`;

    const response = await fetch(url);
    if (!response.ok) return null;

    const data = (await response.json()) as {
      pairs: Array<{ priceUsd: string }> | null;
    };

    return data.pairs?.[0]?.priceUsd ?? null;
  } catch {
    return null;
  }
}

async function fetchCoinGeckoSolPrice(): Promise<string | null> {
  try {
    const response = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd"
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      solana?: { usd?: number };
    };
    const price = data.solana?.usd;
    return price ? String(price) : null;
  } catch {
    return null;
  }
}

async function fetchCoinGeckoHistoricalSolPrice(
  date: Date
): Promise<string | null> {
  try {
    const dd = String(date.getUTCDate()).padStart(2, "0");
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = date.getUTCFullYear();
    const dateStr = `${dd}-${mm}-${yyyy}`;

    const response = await fetch(
      `https://api.coingecko.com/api/v3/coins/solana/history?date=${dateStr}&localization=false`
    );
    if (!response.ok) return null;

    const data = (await response.json()) as {
      market_data?: { current_price?: { usd?: number } };
    };
    const price = data.market_data?.current_price?.usd;
    return price ? String(price) : null;
  } catch {
    return null;
  }
}

// In-memory cache for historical prices during a sync session (date string -> price)
const historicalPriceCache = new Map<string, string>();

export async function getHistoricalSolPrice(blockTime: number): Promise<string> {
  const tradeDate = new Date(blockTime * 1000);
  const dateKey = tradeDate.toISOString().slice(0, 10); // "YYYY-MM-DD"

  // Check in-memory cache first (avoids repeated API calls for same date)
  const memCached = historicalPriceCache.get(dateKey);
  if (memCached) return memCached;

  // Check DB cache with a special key format for historical prices
  const cacheKey = `${NATIVE_SOL_MINT}:${dateKey}`;
  const cached = await getCachedPrice(cacheKey);
  if (cached) {
    historicalPriceCache.set(dateKey, cached.priceUsd);
    return cached.priceUsd;
  }

  // If the trade is from today, use the current price
  const today = new Date().toISOString().slice(0, 10);
  if (dateKey === today) {
    const currentPrice = await getSolPrice();
    historicalPriceCache.set(dateKey, currentPrice);
    await cachePrice(cacheKey, currentPrice, "1");
    return currentPrice;
  }

  // Fetch historical price from CoinGecko (with retry + delay for rate limits)
  const historicalPrice = await fetchWithRetry(
    () => fetchCoinGeckoHistoricalSolPrice(tradeDate),
    2,
    5000
  );
  if (historicalPrice) {
    historicalPriceCache.set(dateKey, historicalPrice);
    await cachePrice(cacheKey, historicalPrice, "1");
    return historicalPrice;
  }

  // Fallback: try Jupiter current price
  const jupiterPrice = await fetchWithRetry(
    () => fetchJupiterPrice(NATIVE_SOL_MINT),
    1,
    2000
  );
  if (jupiterPrice) {
    historicalPriceCache.set(dateKey, jupiterPrice);
    await cachePrice(cacheKey, jupiterPrice, "1");
    return jupiterPrice;
  }

  // Last resort: use any previously cached SOL price (even expired)
  const anyPrice = await getAnyCachedPrice(NATIVE_SOL_MINT);
  if (anyPrice) {
    historicalPriceCache.set(dateKey, anyPrice);
    return anyPrice;
  }

  // Absolute last resort: check if any historical date was already fetched
  for (const [, price] of historicalPriceCache) {
    return price; // Use any price we've seen this session
  }

  throw new Error("Failed to fetch SOL price from all sources");
}

export async function getSolPrice(): Promise<string> {
  const cached = await getCachedPrice(NATIVE_SOL_MINT);
  if (cached) return cached.priceUsd;

  // Try Jupiter first (more generous rate limits)
  const jupiterPrice = await fetchJupiterPrice(NATIVE_SOL_MINT);
  if (jupiterPrice) {
    await cachePrice(NATIVE_SOL_MINT, jupiterPrice, "1");
    return jupiterPrice;
  }

  // CoinGecko as fallback
  const cgPrice = await fetchCoinGeckoSolPrice();
  if (cgPrice) {
    await cachePrice(NATIVE_SOL_MINT, cgPrice, "1");
    return cgPrice;
  }

  // Last resort: any cached price even if expired
  const anyPrice = await getAnyCachedPrice(NATIVE_SOL_MINT);
  if (anyPrice) return anyPrice;

  throw new Error("Failed to fetch SOL price from all sources");
}

export async function getTokenPrice(
  tokenMint: string
): Promise<{ priceUsd: string; priceSol: string }> {
  const cached = await getCachedPrice(tokenMint);
  if (cached) return cached;

  // Fetch SOL price for conversion
  const solPriceUsd = await getSolPrice();

  // Try Jupiter first
  const jupiterPrice = await fetchJupiterPrice(tokenMint);
  if (jupiterPrice) {
    const priceSol = new Decimal(jupiterPrice)
      .div(new Decimal(solPriceUsd))
      .toFixed();
    await cachePrice(tokenMint, jupiterPrice, priceSol);
    return { priceUsd: jupiterPrice, priceSol };
  }

  // Fallback to DexScreener
  const dexPrice = await fetchDexScreenerPrice(tokenMint);
  if (dexPrice) {
    const priceSol = new Decimal(dexPrice)
      .div(new Decimal(solPriceUsd))
      .toFixed();
    await cachePrice(tokenMint, dexPrice, priceSol);
    return { priceUsd: dexPrice, priceSol };
  }

  throw new Error(`Failed to fetch price for token ${tokenMint}`);
}
