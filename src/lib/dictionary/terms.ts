export interface DictionaryTerm {
  term: string;
  definition: string;
}

export const DICTIONARY_TERMS: DictionaryTerm[] = [
  {
    term: "Stack Exchange",
    definition:
      "GroundCover's fan exit lane — list coins from your stack for SOL at RAP-fair prices. Opens after week 1 (basic), full band on DrakeCoin graduation. Safer than panic-selling the chart on a red day.",
  },
  {
    term: "Liquidity health",
    definition:
      "How much SOL is actually in the trade pool vs the coin's market cap. High MC with low pool depth = thin market — price can jump even if fans keep buying. GroundCover shows this so fan trades aren't blocked without explanation.",
  },
  {
    term: "Stack market",
    definition:
      "GroundCover's fan-first lane — small verified stacks, buy caps, and impact limits so degens can't wreck your entry. Default for new fans.",
  },
  {
    term: "Chart market",
    definition:
      "Live price chart lane inside each coin — degens and curious fans trade here. Fan safety caps still apply (slippage, impact, daily limits). Unlock after practice or your first stack.",
  },
  {
    term: "Price impact",
    definition:
      "How much your trade moves the price. High impact often means the pool is thin or a whale/degen just traded — GroundCover blocks fan trades above safe impact limits.",
  },
  {
    term: "Bundled",
    definition:
      "Multiple wallets buy in the same block or bundle, often insiders or snipers coordinating at launch.",
  },
  {
    term: "Snipers",
    definition:
      "Bots or wallets that buy immediately at launch to front-run slower buyers and capture early upside.",
  },
  {
    term: "Cooling off (red day)",
    definition:
      "When a coin dips after hype — normal for artist memecoins, like a song trending then settling. On verified GroundCover launches it usually isn't a rug — check artist updates instead of panic selling.",
  },
  {
    term: "Retrace",
    definition:
      "A pullback in price after a pump — profit-taking before the move continues or fades.",
  },
  {
    term: "Rug / rug pull",
    definition:
      "When a dev or insider drains liquidity or dumps tokens, collapsing the price.",
  },
  {
    term: "LP (liquidity pool)",
    definition:
      "On-chain pool of tokens + SOL that enables trading. Removing LP kills the market.",
  },
  {
    term: "Mint / CA",
    definition:
      "The token's contract address on Solana — the unique ID for the coin (not your wallet).",
  },
  {
    term: "Vesting",
    definition:
      "Tokens unlock over time instead of all at once, reducing instant insider dumps.",
  },
  {
    term: "Market cap (MC)",
    definition:
      "Price × circulating supply — rough size of the coin, not cash in the project.",
  },
  {
    term: "Whale",
    definition:
      "A wallet holding a large share of supply; their buys and sells move the chart.",
  },
  {
    term: "Slippage",
    definition:
      "Difference between the quoted price and what you actually get when the swap executes.",
  },
  {
    term: "Front-run",
    definition:
      "Buying or selling ahead of others who are about to move the price (often via bots).",
  },
  {
    term: "Paper hands",
    definition: "Selling quickly on small dips or fear instead of holding through volatility.",
  },
  {
    term: "Diamond hands",
    definition: "Holding through drawdowns without panic selling.",
  },
  {
    term: "Honeypot",
    definition:
      "A scam token you can buy but not sell — your SOL is trapped once you swap in.",
  },
];
