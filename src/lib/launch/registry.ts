import { promises as fs } from "fs";
import path from "path";
import { normalizeRegisteredLaunch } from "./normalize";
import type { RegisteredLaunch } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const LAUNCHES_FILE = path.join(DATA_DIR, "launches.json");

async function ensureDataFile(): Promise<RegisteredLaunch[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    const raw = await fs.readFile(LAUNCHES_FILE, "utf-8");
    const parsed = JSON.parse(raw) as RegisteredLaunch[];
    return parsed.map((launch) => normalizeRegisteredLaunch(launch));
  } catch {
    await fs.writeFile(LAUNCHES_FILE, "[]", "utf-8");
    return [];
  }
}

async function writeLaunches(launches: RegisteredLaunch[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(LAUNCHES_FILE, JSON.stringify(launches, null, 2), "utf-8");
}

export async function getAllLaunches(): Promise<RegisteredLaunch[]> {
  return ensureDataFile();
}

export async function getLaunchByMint(mint: string): Promise<RegisteredLaunch | null> {
  const launches = await ensureDataFile();
  return launches.find((launch) => launch.mint === mint) ?? null;
}

export async function getLaunchesByOwner(ownerUserId: string): Promise<RegisteredLaunch[]> {
  const launches = await ensureDataFile();
  return launches.filter((launch) => launch.ownerUserId === ownerUserId);
}

export async function registerLaunch(launch: RegisteredLaunch): Promise<RegisteredLaunch> {
  const launches = await ensureDataFile();
  const existing = launches.findIndex((item) => item.mint === launch.mint);

  if (existing >= 0) {
    launches[existing] = launch;
  } else {
    launches.unshift(launch);
  }

  await writeLaunches(launches);
  return launch;
}

export async function updateLaunch(
  mint: string,
  patch: Partial<RegisteredLaunch>,
): Promise<RegisteredLaunch | null> {
  const launches = await ensureDataFile();
  const index = launches.findIndex((item) => item.mint === mint);
  if (index < 0) return null;

  launches[index] = { ...launches[index], ...patch };
  await writeLaunches(launches);
  return launches[index];
}
