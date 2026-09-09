export function computeHoardScore(params: {
  topHolderPct: number;
  top10Pct: number;
  liquidityToMcPct: number;
  holderCount: number;
}): number {
  const concentration = Math.min(
    70,
    params.top10Pct * 1.35 + params.topHolderPct * 0.85,
  );
  const illiquidity = Math.min(
    25,
    Math.max(0, 22 - params.liquidityToMcPct * 3.5),
  );
  const breadth = Math.min(15, Math.log10(Math.max(params.holderCount, 1)) * 6);
  return Math.round(Math.min(100, concentration + illiquidity + breadth));
}

export function liquidityToMcPct(liquidityUsd: number, marketCapUsd: number): number {
  if (marketCapUsd <= 0) return 0;
  return (liquidityUsd / marketCapUsd) * 100;
}
