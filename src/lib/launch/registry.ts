import { promises as fs } from "fs";
import path from "path";
import { normalizeRegisteredLaunch } from "./normalize";
import type { RegisteredLaunch } from "./types";
import {
  ensureLaunchesImportedFromFiles,
  shouldUseSupabase,
} from "@/lib/supabase/registry-backend";
import { isLaunchesSchemaReady } from "@/lib/supabase/health";
import {
  supabaseGetAllLaunches,
  supabaseGetLaunchByMint,
  supabaseGetLaunchesByOwner,
  supabaseImportLaunches,
  supabaseLaunchCount,
  supabaseRegisterLaunch,
  supabaseUpdateLaunch,
} from "@/lib/supabase/launches-store";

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

async function persistLaunch(launch: RegisteredLaunch): Promise<RegisteredLaunch> {
  const normalized = normalizeRegisteredLaunch(launch);
  const launches = await ensureDataFile();
  const index = launches.findIndex((item) => item.mint === normalized.mint);

  if (index >= 0) {
    launches[index] = normalized;
  } else {
    launches.unshift(normalized);
  }

  await writeLaunches(launches);
  return normalized;
}

async function maybeMigrateLaunchesFromFiles(): Promise<void> {
  await ensureLaunchesImportedFromFiles(async () => {
    const count = await supabaseLaunchCount();
    if (count > 0) return;
    const local = await ensureDataFile();
    if (local.length > 0) {
      await supabaseImportLaunches(local);
    }
  });
}

export async function syncLaunchToSupabase(
  launch: RegisteredLaunch,
): Promise<{ ok: boolean; error?: string }> {
  if (!shouldUseSupabase()) {
    return { ok: false, error: "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set" };
  }
  if (!(await isLaunchesSchemaReady())) {
    return { ok: false, error: "launches.payload column missing — run 002_jsonb_storage.sql" };
  }

  try {
    await maybeMigrateLaunchesFromFiles();
    await supabaseRegisterLaunch(launch);
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Supabase write failed";
    console.error("[registry] Supabase launch sync failed:", error);
    return { ok: false, error: message };
  }
}

async function writeLaunch(launch: RegisteredLaunch): Promise<RegisteredLaunch> {
  const saved = await persistLaunch(launch);
  await syncLaunchToSupabase(saved);
  return saved;
}

export async function getAllLaunches(): Promise<RegisteredLaunch[]> {
  if (shouldUseSupabase() && (await isLaunchesSchemaReady())) {
    try {
      await maybeMigrateLaunchesFromFiles();
      const fromDb = await supabaseGetAllLaunches();
      if (fromDb.length > 0) return fromDb;
    } catch (error) {
      console.error("[registry] Supabase getAllLaunches failed:", error);
    }
  }
  return ensureDataFile();
}

export async function getLaunchByMint(mint: string): Promise<RegisteredLaunch | null> {
  if (shouldUseSupabase() && (await isLaunchesSchemaReady())) {
    try {
      await maybeMigrateLaunchesFromFiles();
      const fromDb = await supabaseGetLaunchByMint(mint);
      if (fromDb) return fromDb;
    } catch (error) {
      console.error("[registry] Supabase getLaunchByMint failed:", error);
    }
  }
  const launches = await ensureDataFile();
  return launches.find((launch) => launch.mint === mint) ?? null;
}

export async function getLaunchesByOwner(ownerUserId: string): Promise<RegisteredLaunch[]> {
  if (shouldUseSupabase() && (await isLaunchesSchemaReady())) {
    try {
      await maybeMigrateLaunchesFromFiles();
      const fromDb = await supabaseGetLaunchesByOwner(ownerUserId);
      if (fromDb.length > 0) return fromDb;
    } catch (error) {
      console.error("[registry] Supabase getLaunchesByOwner failed:", error);
    }
  }
  const launches = await ensureDataFile();
  return launches.filter((launch) => launch.ownerUserId === ownerUserId);
}

export async function registerLaunch(launch: RegisteredLaunch): Promise<RegisteredLaunch> {
  return writeLaunch(launch);
}

export async function updateLaunch(
  mint: string,
  patch: Partial<RegisteredLaunch>,
): Promise<RegisteredLaunch | null> {
  const existing = await getLaunchByMint(mint);
  if (!existing) return null;

  if (shouldUseSupabase() && (await isLaunchesSchemaReady())) {
    try {
      const updated = await supabaseUpdateLaunch(mint, patch);
      if (updated) {
        await persistLaunch(updated);
        return updated;
      }
    } catch (error) {
      console.error("[registry] Supabase updateLaunch failed:", error);
    }
  }

  const launches = await ensureDataFile();
  const index = launches.findIndex((item) => item.mint === mint);
  if (index < 0) return null;

  const merged = normalizeRegisteredLaunch({ ...launches[index], ...patch });
  launches[index] = merged;
  await writeLaunches(launches);
  await syncLaunchToSupabase(merged);
  return merged;
}
