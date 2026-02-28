import Decimal from "decimal.js";
import type { FeeBreakdown, TerminalFeeConfig } from "@/types";

export interface FeeCalculationInput {
  gasFeeSOL: string;
  priorityFeeSOL: string;
  solTransfersToFeeRecipients: Array<{ recipient: string; amountSOL: string }>;
  terminalFeeConfig: TerminalFeeConfig | null;
  solPriceUsd: string;
  tradeVolumeSol: string;
}

export function calculateFees(input: FeeCalculationInput): FeeBreakdown {
  const solPrice = new Decimal(input.solPriceUsd);

  // Gas fee
  const gasSol = new Decimal(input.gasFeeSOL);
  const gasUsd = gasSol.times(solPrice);

  // Priority fee
  const prioritySol = new Decimal(input.priorityFeeSOL);
  const priorityUsd = prioritySol.times(solPrice);

  // Platform fee
  let platformSol: Decimal;
  let platformFeePercent: Decimal;

  // Sum on-chain transfers to fee recipients
  const onChainFeeSol = input.solTransfersToFeeRecipients.reduce(
    (sum, t) => sum.plus(new Decimal(t.amountSOL)),
    new Decimal(0)
  );

  if (onChainFeeSol.greaterThan(0)) {
    // Use actual on-chain fee
    platformSol = onChainFeeSol;
    const volume = new Decimal(input.tradeVolumeSol);
    platformFeePercent = volume.isZero()
      ? new Decimal(0)
      : platformSol.div(volume).times(100);
  } else if (input.terminalFeeConfig && input.terminalFeeConfig.feePercent > 0) {
    // Fall back to configured fee percent
    platformFeePercent = new Decimal(input.terminalFeeConfig.feePercent);
    platformSol = new Decimal(input.tradeVolumeSol)
      .times(platformFeePercent)
      .div(100);
  } else {
    // No terminal or zero fee
    platformSol = new Decimal(0);
    platformFeePercent = new Decimal(0);
  }

  const platformUsd = platformSol.times(solPrice);

  // Totals
  const totalSol = gasSol.plus(prioritySol).plus(platformSol);
  const totalUsd = gasUsd.plus(priorityUsd).plus(platformUsd);

  return {
    gasFeeSOL: gasSol.toFixed(9),
    gasFeeUSD: gasUsd.toFixed(4),
    priorityFeeSOL: prioritySol.toFixed(9),
    priorityFeeUSD: priorityUsd.toFixed(4),
    platformFeeSOL: platformSol.toFixed(9),
    platformFeeUSD: platformUsd.toFixed(4),
    platformFeePercent: platformFeePercent.toFixed(4),
    totalFeeSOL: totalSol.toFixed(9),
    totalFeeUSD: totalUsd.toFixed(4),
  };
}
