import type { KolLeaderboardEntry } from "@/lib/demo/types";

const HANDLES = [
  "chartwizard", "solalpha", "memelord", "rapstack", "degenqueen", "whalewatch",
  "pnlking", "bagholder", "mooncaller", "liquidity", "stackgod", "demotrader",
  "vaultflex", "coinhunter", "alphadog", "flowstate", "greenonly", "winstreak",
  "kolflare", "traderj", "mintmover", "poolshark", "chartninja", "solscout",
  "hypebeast", "entrygod", "exitplan", "riskoff", "sizeup", "scalperx",
  "swinglord", "perpdemon", "spotmaxi", "demofan", "groundcover", "stacker",
  "rapcoin", "beatdrop", "premiere", "holder1", "holder2", "fanboy",
  "cryptosis", "wagmi", "ngmi", "rektproof", "smartmoney", "dumbmoney",
  "influencer", "threadboi", "spaceshost", "clipfarmer", "kolenergy",
  "tokentalk", "chartpost", "winpost", "losspost", "comeback", "grindset",
  "solseason", "memeseason", "bullrun", "bearproof", "sideways", "breakout",
  "support", "resistance", "fibking", "macdaddy", "rsiplayer", "volumeup",
  "lowcap", "midcap", "highconv", "conviction", "paperhands", "diamond",
  "earlybird", "latesell", "perfect", "almost", "closeone", "bigwin",
  "smallwin", "tinywin", "megawin", "ultrawin", "legend", "goat",
  "challenger", "contender", "climber", "surger", "riser", "newblood",
  "veteran", "ogtrader", "dayone", "weekone", "monthone", "yearone",
  "practice", "livemode", "promode", "fanmode", "devmode", "testnet",
];

const DISPLAY_NAMES = [
  "Chart Wizard", "SOL Alpha", "Meme Lord", "Rap Stack", "Degen Queen", "Whale Watch",
  "PnL King", "Reformed Bag", "Moon Caller", "Liquidity Lee", "Stack God", "Demo Trader",
  "Vault Flex", "Coin Hunter", "Alpha Dog", "Flow State", "Green Only", "Win Streak",
  "KOL Flare", "Trader J", "Mint Mover", "Pool Shark", "Chart Ninja", "SOL Scout",
  "Hype Beast", "Entry God", "Exit Plan", "Risk Off", "Size Up", "Scalper X",
  "Swing Lord", "Perp Demon", "Spot Maxi", "Demo Fan", "GroundCover", "Stacker",
  "Rap Coin", "Beat Drop", "Premiere", "Holder One", "Holder Two", "Fan Boy",
  "Cryptosis", "WAGMI", "NGMI", "Rekt Proof", "Smart Money", "Dumb Money",
  "Influencer", "Thread Boi", "Spaces Host", "Clip Farmer", "KOL Energy",
  "Token Talk", "Chart Post", "Win Post", "Loss Post", "Comeback", "Grindset",
  "SOL Season", "Meme Season", "Bull Run", "Bear Proof", "Sideways", "Breakout",
  "Support", "Resistance", "Fib King", "MAC Daddy", "RSI Player", "Volume Up",
  "Low Cap", "Mid Cap", "High Conv", "Conviction", "Paper Hands", "Diamond",
  "Early Bird", "Late Sell", "Perfect", "Almost", "Close One", "Big Win",
  "Small Win", "Tiny Win", "Mega Win", "Ultra Win", "Legend", "GOAT",
  "Challenger", "Contender", "Climber", "Surger", "Riser", "New Blood",
  "Veteran", "OG Trader", "Day One", "Week One", "Month One", "Year One",
  "Practice", "Live Mode", "Pro Mode", "Fan Mode", "Dev Mode", "Testnet",
];

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildKolPool(count: number): Omit<KolLeaderboardEntry, "rank">[] {
  const rand = seededRandom(42);
  const entries: Omit<KolLeaderboardEntry, "rank">[] = [];

  for (let index = 0; index < count; index += 1) {
    const tierBoost = Math.max(0, 1 - index / count);
    const wins = Math.round(40 + tierBoost * 420 + rand() * 80);
    const losses = Math.round(wins * (0.15 + rand() * 0.45));
    const winRate = wins / Math.max(1, wins + losses);
    const totalPnlUsd = Math.round(
      (8_000 + tierBoost * 890_000 + rand() * 120_000 + wins * (120 + rand() * 380)) *
        (0.55 + winRate * 0.9),
    );
    const volumeUsd = Math.round(totalPnlUsd * (6 + rand() * 14) + wins * 2_500);
    const bestTradeUsd = Math.round(totalPnlUsd * (0.08 + rand() * 0.22));
    const streak = Math.round(1 + tierBoost * 18 + rand() * 8);

    entries.push({
      id: `kol-${index + 1}`,
      handle: HANDLES[index % HANDLES.length] ?? `kol${index + 1}`,
      displayName: DISPLAY_NAMES[index % DISPLAY_NAMES.length] ?? `KOL ${index + 1}`,
      wins,
      losses,
      winRate,
      totalPnlUsd,
      volumeUsd,
      bestTradeUsd,
      streak,
    });
  }

  return entries.sort((a, b) => {
    if (b.totalPnlUsd !== a.totalPnlUsd) return b.totalPnlUsd - a.totalPnlUsd;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.winRate - a.winRate;
  });
}

const KOL_TOP_100: KolLeaderboardEntry[] = buildKolPool(100).map((entry, index) => ({
  ...entry,
  rank: index + 1,
}));

export async function fetchKolLeaderboard(limit = 100): Promise<KolLeaderboardEntry[]> {
  return KOL_TOP_100.slice(0, Math.min(limit, KOL_TOP_100.length));
}
