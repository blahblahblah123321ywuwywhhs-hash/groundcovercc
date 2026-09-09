import { DEMO_TOKEN } from "@/lib/demo/demo-coin";
import { fetchVerifiedTokenFeed } from "@/lib/token/analytics";
import type { TokenDetail } from "@/lib/types";

export async function getLeaderboardTokens(): Promise<TokenDetail[]> {
  const verified = await fetchVerifiedTokenFeed();
  const seen = new Set(verified.map((token) => token.address));
  if (!seen.has(DEMO_TOKEN.address)) {
    return [DEMO_TOKEN, ...verified];
  }
  return verified;
}
