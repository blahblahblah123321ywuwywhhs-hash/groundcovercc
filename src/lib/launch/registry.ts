import { promises as fs } from "fs";
import path from "path";
import { normalizeRegisteredLaunch } from "./normalize";
import type { RegisteredLaunch } from "./types";

const isServerless = Boolean(
  process.env.VERCEL ||
  process.env.VERCEL_ENV ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.cwd() === "/var/task",
);

const BUNDLED_LAUNCHES_FILE = path.join(process.cwd(), "data", "launches.json");

function getStoragePaths() {
  if (isServerless) {
    const dataDir = path.join("/tmp", "groundcover");
    return {
      dataDir,
      launchesFile: path.join(dataDir, "launches.json"),
    };
  }

  const dataDir = path.join(process.cwd(), "data");
  return {
    dataDir,
    launchesFile: path.join(dataDir, "launches.json"),
  };
}

async function seedLaunchesFile(launchesFile: string): Promise<RegisteredLaunch[]> {
  if (isServerless) {
    try {
      const raw = await fs.readFile(BUNDLED_LAUNCHES_FILE, "utf-8");
      await fs.writeFile(launchesFile, raw, "utf-8");
      const parsed = JSON.parse(raw) as RegisteredLaunch[];
      return parsed.map((launch) => normalizeRegisteredLaunch(launch));
    } catch {
      // Fall through to empty registry.
    }
  }

  await fs.writeFile(launchesFile, "[]", "utf-8");
  return [];
}

async function ensureDataFile(): Promise<RegisteredLaunch[]> {
  const { dataDir, launchesFile } = getStoragePaths();
  await fs.mkdir(dataDir, { recursive: true });

  try {
    const raw = await fs.readFile(launchesFile, "utf-8");
    const parsed = JSON.parse(raw) as RegisteredLaunch[];
    return parsed.map((launch) => normalizeRegisteredLaunch(launch));
  } catch {
    return seedLaunchesFile(launchesFile);
  }
}

async function writeLaunches(launches: RegisteredLaunch[]): Promise<void> {
  const { dataDir, launchesFile } = getStoragePaths();
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(launchesFile, JSON.stringify(launches, null, 2), "utf-8");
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
