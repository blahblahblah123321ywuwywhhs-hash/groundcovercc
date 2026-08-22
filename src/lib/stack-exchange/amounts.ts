import { TOKEN_DECIMALS } from "@/lib/launch/constants";

export function uiAmountToRaw(tokenAmount: string, decimals = TOKEN_DECIMALS): bigint {
  return BigInt(tokenAmount) * BigInt(10 ** decimals);
}
