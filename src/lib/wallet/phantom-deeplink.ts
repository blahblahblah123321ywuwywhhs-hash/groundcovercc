const SOL_MINT = "So11111111111111111111111111111111111111112";

export function buildJupiterSwapUrl(outputMint: string, inputMint = SOL_MINT): string {
  return `https://jup.ag/swap/${inputMint}-${outputMint}`;
}

export function buildPhantomBrowseUrl(targetUrl: string): string {
  return `https://phantom.app/ul/browse/${encodeURIComponent(targetUrl)}?ref=groundcover`;
}

export function buildSwapDeeplinks(outputMint: string, side: "buy" | "sell" = "buy") {
  const inputMint = side === "buy" ? SOL_MINT : outputMint;
  const swapInputMint = side === "buy" ? SOL_MINT : outputMint;
  const swapOutputMint = side === "buy" ? outputMint : SOL_MINT;
  const jupiterUrl = buildJupiterSwapUrl(swapOutputMint, swapInputMint);

  return {
    side,
    inputMint,
    outputMint: side === "buy" ? outputMint : SOL_MINT,
    jupiterUrl,
    phantomBrowseUrl: buildPhantomBrowseUrl(jupiterUrl),
    dexScreenerUrl: `https://dexscreener.com/solana/${outputMint}`,
  };
}
