export const DEMO_PORTFOLIO_STORAGE_KEY = "groundcover-demo-portfolio";
export const DEMO_PORTFOLIO_CHANGED_EVENT = "groundcover-demo-portfolio-changed";
const STORAGE_KEY = DEMO_PORTFOLIO_STORAGE_KEY;
const STARTING_SOL = 10;

export interface DemoPortfolio {
  sol: number;
  demoTokens: number;
  costBasisUsd: number;
  realizedPnlUsd: number;
  updatedAt: number;
}

export interface DemoPnlSnapshot {
  holdingsUsd: number;
  unrealizedUsd: number;
  realizedUsd: number;
  totalUsd: number;
  totalPct: number;
}

function defaultPortfolio(): DemoPortfolio {
  return {
    sol: STARTING_SOL,
    demoTokens: 0,
    costBasisUsd: 0,
    realizedPnlUsd: 0,
    updatedAt: Date.now(),
  };
}

function normalizePortfolio(raw: Partial<DemoPortfolio>): DemoPortfolio {
  return {
    sol: raw.sol ?? STARTING_SOL,
    demoTokens: raw.demoTokens ?? 0,
    costBasisUsd: raw.costBasisUsd ?? 0,
    realizedPnlUsd: raw.realizedPnlUsd ?? 0,
    updatedAt: raw.updatedAt ?? Date.now(),
  };
}

export function loadDemoPortfolio(): DemoPortfolio {
  if (typeof window === "undefined") return defaultPortfolio();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPortfolio();
    return normalizePortfolio(JSON.parse(raw) as Partial<DemoPortfolio>);
  } catch {
    return defaultPortfolio();
  }
}

export function saveDemoPortfolio(portfolio: DemoPortfolio): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio));
  window.dispatchEvent(new CustomEvent(DEMO_PORTFOLIO_CHANGED_EVENT));
}

export function resetDemoPortfolio(): DemoPortfolio {
  const portfolio = defaultPortfolio();
  saveDemoPortfolio(portfolio);
  return portfolio;
}

/** Top up practice SOL to 10 without wiping DEMO holdings. */
export function refillDemoSol(): DemoPortfolio {
  const current = loadDemoPortfolio();
  const portfolio = {
    ...current,
    sol: Math.max(current.sol, STARTING_SOL),
    updatedAt: Date.now(),
  };
  saveDemoPortfolio(portfolio);
  return portfolio;
}

export function computeDemoPnl(portfolio: DemoPortfolio, priceUsd: number): DemoPnlSnapshot {
  const holdingsUsd = portfolio.demoTokens * priceUsd;
  const unrealizedUsd = holdingsUsd - portfolio.costBasisUsd;
  const totalUsd = unrealizedUsd + portfolio.realizedPnlUsd;
  const basis = portfolio.costBasisUsd > 0 ? portfolio.costBasisUsd : holdingsUsd;
  const totalPct = basis > 0 ? (unrealizedUsd / basis) * 100 : 0;

  return {
    holdingsUsd,
    unrealizedUsd,
    realizedUsd: portfolio.realizedPnlUsd,
    totalUsd,
    totalPct,
  };
}

export function demoBuy(
  portfolio: DemoPortfolio,
  solAmount: number,
  priceUsd: number,
): DemoPortfolio | null {
  if (solAmount <= 0 || solAmount > portfolio.sol) return null;
  const tokensReceived = (solAmount * 150) / priceUsd;
  return {
    sol: portfolio.sol - solAmount,
    demoTokens: portfolio.demoTokens + tokensReceived,
    costBasisUsd: portfolio.costBasisUsd + solAmount * 150,
    realizedPnlUsd: portfolio.realizedPnlUsd,
    updatedAt: Date.now(),
  };
}

export function demoSell(
  portfolio: DemoPortfolio,
  tokenAmount: number,
  priceUsd: number,
): DemoPortfolio | null {
  if (tokenAmount <= 0 || tokenAmount > portfolio.demoTokens) return null;

  const soldRatio = tokenAmount / portfolio.demoTokens;
  const costRemoved = portfolio.costBasisUsd * soldRatio;
  const proceedsUsd = tokenAmount * priceUsd;
  const realized = proceedsUsd - costRemoved;
  const solReceived = proceedsUsd / 150;

  return {
    sol: portfolio.sol + solReceived,
    demoTokens: portfolio.demoTokens - tokenAmount,
    costBasisUsd: portfolio.costBasisUsd - costRemoved,
    realizedPnlUsd: portfolio.realizedPnlUsd + realized,
    updatedAt: Date.now(),
  };
}
