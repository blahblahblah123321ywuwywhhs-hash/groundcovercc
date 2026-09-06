import { promises as fs } from "fs";
import path from "path";
import type { PlatformUser, RapDevStatus } from "./types";
import { normalizeEmail } from "@/lib/auth/email-normalize";
import {
  ensureUsersImportedFromFiles,
  shouldUseSupabase,
} from "@/lib/supabase/registry-backend";
import { isUsersSchemaReady } from "@/lib/supabase/health";
import {
  supabaseGetAllUsers,
  supabaseGetUserByEmail,
  supabaseGetUserById,
  supabaseGetUserByUsername,
  supabaseImportUsers,
  supabaseRekeyUser,
  supabaseUpsertUser,
  supabaseUserCount,
} from "@/lib/supabase/users-store";

const BUNDLED_USERS_FILE = path.join(process.cwd(), "data", "users.json");
const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_USERS_FILE = path.join(LOCAL_DATA_DIR, "users.json");
const SERVERLESS_DATA_DIR = path.join("/tmp", "groundcover");
const SERVERLESS_USERS_FILE = path.join(SERVERLESS_DATA_DIR, "users.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function parseUsers(raw: string): PlatformUser[] {
  return JSON.parse(raw) as PlatformUser[];
}

async function readFileIfExists(filePath: string): Promise<PlatformUser[] | null> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return parseUsers(raw);
  } catch {
    return null;
  }
}

async function ensureUsersFile(): Promise<PlatformUser[]> {
  if (isLocalDev()) {
    await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
    const local = await readFileIfExists(LOCAL_USERS_FILE);
    if (local) return local;
    await fs.writeFile(LOCAL_USERS_FILE, "[]", "utf-8");
    return [];
  }

  const cached = await readFileIfExists(SERVERLESS_USERS_FILE);
  if (cached) return cached;

  const bundled = await readFileIfExists(BUNDLED_USERS_FILE);
  if (bundled) {
    await fs.mkdir(SERVERLESS_DATA_DIR, { recursive: true });
    await fs.writeFile(SERVERLESS_USERS_FILE, JSON.stringify(bundled, null, 2), "utf-8");
    return bundled;
  }

  await fs.mkdir(SERVERLESS_DATA_DIR, { recursive: true });
  await fs.writeFile(SERVERLESS_USERS_FILE, "[]", "utf-8");
  return [];
}

async function writeUsers(users: PlatformUser[]): Promise<void> {
  if (isLocalDev()) {
    await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
    await fs.writeFile(LOCAL_USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
    return;
  }

  await fs.mkdir(SERVERLESS_DATA_DIR, { recursive: true });
  await fs.writeFile(SERVERLESS_USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

async function findUserInFileById(userId: string): Promise<PlatformUser | null> {
  const users = await ensureUsersFile();
  return users.find((user) => user.id === userId) ?? null;
}

async function findUserInFileByEmail(email: string): Promise<PlatformUser | null> {
  const normalized = normalizeEmail(email);
  const users = await ensureUsersFile();
  return users.find((user) => normalizeEmail(user.email) === normalized) ?? null;
}

async function findUserInFileByUsername(username: string): Promise<PlatformUser | null> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;
  const users = await ensureUsersFile();
  return users.find((user) => user.username?.trim().toLowerCase() === normalized) ?? null;
}

async function persistUserToFile(user: PlatformUser): Promise<PlatformUser> {
  const users = await ensureUsersFile();
  const byId = users.findIndex((entry) => entry.id === user.id);
  const byEmail = users.findIndex(
    (entry) => normalizeEmail(entry.email) === normalizeEmail(user.email),
  );
  const withoutDuplicate =
    byEmail >= 0 && users[byEmail]?.id !== user.id
      ? users.filter((_, index) => index !== byEmail)
      : users;
  const index = withoutDuplicate.findIndex((entry) => entry.id === user.id);
  if (index >= 0) {
    withoutDuplicate[index] = user;
  } else {
    withoutDuplicate.unshift(user);
  }
  await writeUsers(withoutDuplicate);
  return user;
}

async function maybeMigrateUsersFromFiles(): Promise<void> {
  await ensureUsersImportedFromFiles(async () => {
    const count = await supabaseUserCount();
    if (count > 0) return;
    const local = await ensureUsersFile();
    if (local.length > 0) {
      await supabaseImportUsers(local);
    }
  });
}

async function readUserById(userId: string): Promise<PlatformUser | null> {
  if (shouldUseSupabase() && (await isUsersSchemaReady())) {
    try {
      await maybeMigrateUsersFromFiles();
      const fromDb = await supabaseGetUserById(userId);
      if (fromDb) return fromDb;
    } catch (error) {
      console.error("[registry] Supabase read by id failed:", error);
    }
  }
  return findUserInFileById(userId);
}

async function readUserByEmail(email: string): Promise<PlatformUser | null> {
  if (shouldUseSupabase() && (await isUsersSchemaReady())) {
    try {
      await maybeMigrateUsersFromFiles();
      const fromDb = await supabaseGetUserByEmail(email);
      if (fromDb) return fromDb;
    } catch (error) {
      console.error("[registry] Supabase read by email failed:", error);
    }
  }
  return findUserInFileByEmail(email);
}

async function writeUser(user: PlatformUser): Promise<PlatformUser> {
  const saved = await persistUserToFile(user);
  await syncUserToSupabase(saved);
  return saved;
}

/** Push a known user record to Supabase (self-heal after migration or failed login sync). */
export async function syncUserToSupabase(
  user: PlatformUser,
): Promise<{ ok: boolean; error?: string }> {
  if (!shouldUseSupabase()) {
    return { ok: false, error: "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set" };
  }
  if (!(await isUsersSchemaReady())) {
    return { ok: false, error: "users.profile column missing — run 002_jsonb_storage.sql" };
  }

  try {
    await maybeMigrateUsersFromFiles();
    const existingByEmail = await supabaseGetUserByEmail(user.email);
    if (existingByEmail && existingByEmail.id !== user.id) {
      await supabaseRekeyUser(existingByEmail.id, user);
    } else {
      await supabaseUpsertUser(user);
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Supabase write failed";
    console.error("[registry] Supabase user sync failed:", error);
    return { ok: false, error: message };
  }
}

export async function getAllUsers(): Promise<PlatformUser[]> {
  if (shouldUseSupabase() && (await isUsersSchemaReady())) {
    try {
      await maybeMigrateUsersFromFiles();
      const fromDb = await supabaseGetAllUsers();
      if (fromDb.length > 0) return fromDb;
    } catch (error) {
      console.error("[registry] Supabase getAllUsers failed:", error);
    }
  }
  return ensureUsersFile();
}

export async function getUserById(userId: string): Promise<PlatformUser | null> {
  return readUserById(userId);
}

export async function getUserByEmail(email: string): Promise<PlatformUser | null> {
  return readUserByEmail(email);
}

export async function getUserByUsername(username: string): Promise<PlatformUser | null> {
  if (shouldUseSupabase() && (await isUsersSchemaReady())) {
    try {
      await maybeMigrateUsersFromFiles();
      const fromDb = await supabaseGetUserByUsername(username);
      if (fromDb) return fromDb;
    } catch (error) {
      console.error("[registry] Supabase read by username failed:", error);
    }
  }
  return findUserInFileByUsername(username);
}

export async function registerEmailUser(input: {
  email: string;
  passwordHash: string;
}): Promise<PlatformUser> {
  const normalized = normalizeEmail(input.email);
  const now = Date.now();
  const existing = await getUserByEmail(normalized);

  if (existing) {
    return writeUser({
      ...existing,
      email: normalized,
      passwordHash: input.passwordHash,
      emailVerified: true,
      authProvider: existing.authProvider ?? "email",
      updatedAt: now,
    });
  }

  return writeUser({
    id: crypto.randomUUID(),
    email: normalized,
    name: normalized.split("@")[0] ?? null,
    image: null,
    username: null,
    bio: null,
    banner: null,
    twitter: null,
    instagram: null,
    soundcloud: null,
    spotify: null,
    walletAddress: null,
    passwordHash: input.passwordHash,
    emailVerified: true,
    authProvider: "email",
    rapDevStatus: "none",
    createdAt: now,
    updatedAt: now,
  });
}

export async function upsertOAuthUser(input: {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
}): Promise<PlatformUser> {
  const now = Date.now();
  const normalizedEmail = normalizeEmail(input.email);
  let existing = await readUserById(input.id);

  if (!existing) {
    existing = await readUserByEmail(normalizedEmail);
  }

  if (existing) {
    return writeUser({
      ...existing,
      id: input.id,
      email: normalizedEmail,
      name: input.name ?? existing.name,
      image: input.image ?? existing.image,
      updatedAt: now,
    });
  }

  return writeUser({
    id: input.id,
    email: normalizedEmail,
    name: input.name ?? null,
    image: input.image ?? null,
    username: null,
    bio: null,
    banner: null,
    twitter: null,
    instagram: null,
    soundcloud: null,
    spotify: null,
    walletAddress: null,
    rapDevStatus: "none",
    createdAt: now,
    updatedAt: now,
  });
}

export async function ensureUserForSession(input: {
  userId: string;
  email?: string | null;
  name?: string | null;
  image?: string | null;
}): Promise<PlatformUser> {
  const existing = await getUserById(input.userId);
  if (existing) return existing;

  if (input.email) {
    const byEmail = await getUserByEmail(input.email);
    if (byEmail) {
      return upsertOAuthUser({
        id: input.userId,
        email: input.email,
        name: input.name ?? byEmail.name,
        image: input.image ?? byEmail.image,
      });
    }
  }

  return upsertOAuthUser({
    id: input.userId,
    email: input.email ?? `${input.userId}@users.groundcover`,
    name: input.name ?? null,
    image: input.image ?? null,
  });
}

export async function updateUser(
  userId: string,
  patch: Partial<PlatformUser>,
): Promise<PlatformUser | null> {
  const existing = await getUserById(userId);
  if (!existing) return null;

  return writeUser({
    ...existing,
    ...patch,
    id: existing.id,
    updatedAt: Date.now(),
  });
}

export async function setRapDevStatus(
  userId: string,
  status: RapDevStatus,
  reviewedBy: string,
): Promise<PlatformUser | null> {
  return updateUser(userId, {
    rapDevStatus: status,
    rapDevReviewedAt: Date.now(),
    rapDevReviewedBy: reviewedBy,
  });
}

export function isRapDevApproved(user: PlatformUser | null | undefined): boolean {
  return user?.rapDevStatus === "approved";
}
