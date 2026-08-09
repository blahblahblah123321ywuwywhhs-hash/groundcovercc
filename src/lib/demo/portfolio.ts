const STORAGE_KEY = "groundcover-demo-portfolio";
const STARTING_SOL = 10;

export interface DemoPortfolio {
  sol: number;
  demoTokens: number;
  updatedAt: number;
}

function defaultPortfolio(): DemoPortfolio {
  return { sol: STARTING_SOL, demoTokens: 0, updatedAt: Date.now() };
}

export function loadDemoPortfolio(): DemoPortfolio {
  if (typeof window === "undefined") return defaultPortfolio();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPortfolio();
    return JSON.parse(raw) as DemoPortfolio;
  } catch {
    return defaultPortfolio();
  }
}

export function saveDemoPortfolio(portfolio: DemoPortfolio): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio));
}

export function resetDemoPortfolio(): DemoPortfolio {
  const portfolio = defaultPortfolio();
  saveDemoPortfolio(portfolio);
  return portfolio;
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
    updatedAt: Date.now(),
  };
}

export function demoSell(
  portfolio: DemoPortfolio,
  tokenAmount: number,
  priceUsd: number,
): DemoPortfolio | null {
  if (tokenAmount <= 0 || tokenAmount > portfolio.demoTokens) return null;
  const solReceived = (tokenAmount * priceUsd) / 150;
  return {
    sol: portfolio.sol + solReceived,
    demoTokens: portfolio.demoTokens - tokenAmount,
    updatedAt: Date.now(),
  };
}
