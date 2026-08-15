import { readJsonObject, writeJsonObject } from "@/lib/storage/json-file";

const FILE = "graduation-streaks.json";

interface StreakState {
  /** ISO date (UTC) when all gates were last met. */
  lastAllMetDate: string | null;
  streakDays: number;
}

type StreakMap = Record<string, StreakState>;

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayUtc(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export async function getGraduationStreakDays(mint: string): Promise<number> {
  const map = await readJsonObject<StreakMap>(FILE, {});
  return map[mint]?.streakDays ?? 0;
}

export async function updateGraduationStreak(
  mint: string,
  allGatesMetToday: boolean,
): Promise<number> {
  const map = await readJsonObject<StreakMap>(FILE, {});
  const today = todayUtc();
  const current = map[mint] ?? { lastAllMetDate: null, streakDays: 0 };

  if (!allGatesMetToday) {
    map[mint] = { lastAllMetDate: null, streakDays: 0 };
    await writeJsonObject(FILE, map);
    return 0;
  }

  if (current.lastAllMetDate === today) {
    return current.streakDays;
  }

  const nextStreak =
    current.lastAllMetDate === yesterdayUtc() ? current.streakDays + 1 : 1;

  map[mint] = { lastAllMetDate: today, streakDays: nextStreak };
  await writeJsonObject(FILE, map);
  return nextStreak;
}
