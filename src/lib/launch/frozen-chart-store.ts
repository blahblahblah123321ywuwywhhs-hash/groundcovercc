import { readJsonObject, writeJsonObject } from "@/lib/storage/json-file";
import type { OhlcvCandle } from "@/lib/types";

const FILE = "frozen-charts.json";

export interface FrozenChartSnapshot {
  mint: string;
  poolAddress: string;
  frozenAt: number;
  priceUsd: number;
  candles: OhlcvCandle[];
}

type FrozenChartMap = Record<string, FrozenChartSnapshot>;

export async function saveFrozenChartSnapshot(
  snapshot: FrozenChartSnapshot,
): Promise<FrozenChartSnapshot> {
  const map = await readJsonObject<FrozenChartMap>(FILE, {});
  map[snapshot.mint] = snapshot;
  await writeJsonObject(FILE, map);
  return snapshot;
}

export async function getFrozenChartSnapshot(mint: string): Promise<FrozenChartSnapshot | null> {
  const map = await readJsonObject<FrozenChartMap>(FILE, {});
  return map[mint] ?? null;
}
