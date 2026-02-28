import type { ParsedTransactionWithMeta } from "@solana/web3.js";
import type { TerminalAdapter } from "./types";
import { axiomAdapter } from "./axiom.adapter";
import { bloomAdapter } from "./bloom.adapter";
import { bullxAdapter } from "./bullx.adapter";
import { padreAdapter } from "./padre.adapter";
import { photonAdapter } from "./photon.adapter";
import { genericAdapter } from "./generic.adapter";

const builtInAdapters: TerminalAdapter[] = [
  axiomAdapter,
  bloomAdapter,
  bullxAdapter,
  padreAdapter,
  photonAdapter,
];

export function detectTerminal(
  tx: ParsedTransactionWithMeta,
  userAdapters?: TerminalAdapter[]
): TerminalAdapter {
  // Check user-configured adapters first
  if (userAdapters) {
    for (const adapter of userAdapters) {
      if (adapter.detect(tx)) return adapter;
    }
  }
  // Fallback to built-in
  for (const adapter of builtInAdapters) {
    if (adapter.detect(tx)) return adapter;
  }
  return genericAdapter;
}

export { builtInAdapters };
