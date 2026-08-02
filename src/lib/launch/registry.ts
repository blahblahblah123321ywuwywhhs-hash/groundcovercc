import { promises as fs } from "fs";
import path from "path";
import { normalizeRegisteredLaunch } from "./normalize";
import type { RegisteredLaunch } from "./types";

const BUNDLED_LAUNCHES_FILE = path.join(process.cwd(), "data", "launches.json");
const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_LAUNCHES_FILE = path.join(LOCAL_DATA_DIR, "launches.json");
const SERVERLESS_DATA_DIR = path.join("/tmp", "groundcover");
const SERVERLESS_LAUNCHES_FILE = path.join(SERVERLESS_DATA_DIR, "launches.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function parseLaunches(raw: string): RegisteredLaunch[] {
  const parsed = JSON.parse(raw) as RegisteredLaunch[];
  return parsed.map((launch) => normalizeRegisteredLaunch(launch));
}

async function readFileIfExists(filePath: string): Promise<RegisteredLaunch[] | null> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return parseLaunches(raw);
  } catch {
    return null;
  }
}

async function ensureDataFile(): Promise<RegisteredLaunch[]> {
  if (isLocalDev()) {
    await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });

    const local = await readFileIfExists(LOCAL_LAUNCHES_FILE);
    if (local) return local;

    await fs.writeFile(LOCAL_LAUNCHES_FILE, "[]", "utf-8");
    return [];
  }

  // Vercel/Lambda: never mkdir under /var/task — only /tmp is writable.
  const cached = await readFileIfExists(SERVERLESS_LAUNCHES_FILE);
  if (cached) return cached;

  const bundled = await readFileIfExists(BUNDLED_LAUNCHES_FILE);
  if (bundled) {
    await fs.mkdir(SERVERLESS_DATA_DIR, { recursive: true });
    await fs.writeFile(SERVERLESS_LAUNCHES_FILE, JSON.stringify(bundled, null, 2), "utf-8");
    return bundled;
  }

  await fs.mkdir(SERVERLESS_DATA_DIR, { recursive: true });
  await fs.writeFile(SERVERLESS_LAUNCHES_FILE, "[]", "utf-8");
  return [];
}

async function writeLaunches(launches: RegisteredLaunch[]): Promise<void> {
  if (isLocalDev()) {
    await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
    await fs.writeFile(LOCAL_LAUNCHES_FILE, JSON.stringify(launches, null, 2), "utf-8");
    return;
  }

  await fs.mkdir(SERVERLESS_DATA_DIR, { recursive: true });
  await fs.writeFile(SERVERLESS_LAUNCHES_FILE, JSON.stringify(launches, null, 2), "utf-8");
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
