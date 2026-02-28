const solFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-US");

/** Format SOL amount with commas and fixed decimals */
export function formatSOL(amount: string, decimals: number = 4): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return "0";
  if (decimals === 4) return solFormatter.format(num);
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/** Format USD amount with $ prefix */
export function formatUSD(amount: string, decimals: number = 2): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return "$0.00";
  if (decimals === 2) return usdFormatter.format(num);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/** Format percentage value */
export function formatPercent(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`;
}

/** Truncate Solana address: "AbCd...xYzW" */
export function truncateAddress(
  address: string,
  chars: number = 4
): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

/** General number formatter with commas */
export function formatNumber(
  value: number | string,
  decimals?: number
): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "0";
  if (decimals !== undefined) {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
  }
  return numberFormatter.format(num);
}
