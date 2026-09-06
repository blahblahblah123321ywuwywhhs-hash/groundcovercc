/**
 * Turn raw Solana RPC / web3.js errors into something readable in the UI.
 */
export function formatRpcError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("403") || message.toLowerCase().includes("access forbidden")) {
    return "Solana RPC blocked this request. Add a free Helius RPC key to RPC_URL (Vercel) and NEXT_PUBLIC_RPC_URL, then redeploy.";
  }

  if (message.includes("429") || message.toLowerCase().includes("rate limit")) {
    return "Solana RPC rate limit hit. Try again in a minute or add a dedicated RPC URL.";
  }

  if (message.includes("fetch failed") || message.includes("Failed to fetch")) {
    return "Network error talking to Solana. Check your connection and RPC settings.";
  }

  return message;
}
