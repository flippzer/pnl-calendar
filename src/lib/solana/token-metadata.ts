import { getHeliusRpcUrl } from "./helius";

// In-memory cache for token symbols during sync
const symbolCache = new Map<string, string | null>();

export async function getTokenSymbol(mint: string): Promise<string | null> {
  const cached = symbolCache.get(mint);
  if (cached !== undefined) return cached;

  try {
    const rpcUrl = getHeliusRpcUrl();
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getAsset",
        params: { id: mint },
      }),
    });

    if (!response.ok) {
      symbolCache.set(mint, null);
      return null;
    }

    const data = (await response.json()) as {
      result?: {
        content?: {
          metadata?: { symbol?: string };
        };
      };
    };

    const symbol = data.result?.content?.metadata?.symbol || null;
    symbolCache.set(mint, symbol);
    return symbol;
  } catch {
    symbolCache.set(mint, null);
    return null;
  }
}
