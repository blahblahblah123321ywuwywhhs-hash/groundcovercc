import { promises as fs } from "fs";
import path from "path";
import type { PlatformUser, RapDevStatus } from "./types";
import { normalizeEmail } from "@/lib/auth/email-normalize";
import {
  ensureUsersImportedFromFiles,
  shouldUseSupabase,
} from "@/lib/supabase/registry-backend";
import {
  supabaseDeleteUser,
  supabaseGetAllUsers,
  supabaseGetUserByEmail,
  supabaseGetUserById,
  supabaseGetUserByUsername,
  supabaseImportUsers,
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

export async function getAllUsers(): Promise<PlatformUser[]> {
  if (shouldUseSupabase()) {
    await maybeMigrateUsersFromFiles();
    return supabaseGetAllUsers();
  }
  return ensureUsersFile();
}

export async function getUserById(userId: string): Promise<PlatformUser | null> {
  if (shouldUseSupabase()) {
    await maybeMigrateUsersFromFiles();
    return supabaseGetUserById(userId);
  }
  const users = await ensureUsersFile();
  return users.find((user) => user.id === userId) ?? null;
}

export async function getUserByEmail(email: string): Promise<PlatformUser | null> {
  if (shouldUseSupabase()) {
    await maybeMigrateUsersFromFiles();
    return supabaseGetUserByEmail(email);
  }
  const normalized = normalizeEmail(email);
  const users = await ensureUsersFile();
  return users.find((user) => normalizeEmail(user.email) === normalized) ?? null;
}

export async function getUserByUsername(username: string): Promise<PlatformUser | null> {
  if (shouldUseSupabase()) {
    await maybeMigrateUsersFromFiles();
    return supabaseGetUserByUsername(username);
  }
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;
  const users = await ensureUsersFile();
  return users.find((user) => user.username?.trim().toLowerCase() === normalized) ?? null;
}

export async function registerEmailUser(input: {
  email: string;
  passwordHash: string;
}): Promise<PlatformUser> {
  const normalized = normalizeEmail(input.email);
  const now = Date.now();
  const existing = await getUserByEmail(normalized);

  if (existing) {
    const updated: PlatformUser = {
      ...existing,
      email: normalized,
      passwordHash: input.passwordHash,
      emailVerified: true,
      authProvider: existing.authProvider ?? "email",
      updatedAt: now,
    };
    if (shouldUseSupabase()) {
      return supabaseUpsertUser(updated);
    }
    const users = await ensureUsersFile();
    const index = users.findIndex((user) => user.id === existing.id);
    users[index] = updated;
    await writeUsers(users);
    return updated;
  }

  const created: PlatformUser = {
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
  };

  if (shouldUseSupabase()) {
    return supabaseUpsertUser(created);
  }

  const users = await ensureUsersFile();
  users.unshift(created);
  await writeUsers(users);
  return created;
}

export async function upsertOAuthUser(input: {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
}): Promise<PlatformUser> {
  const now = Date.now();
  const normalizedEmail = normalizeEmail(input.email);
  let existing = await getUserById(input.id);

  if (!existing) {
    existing = await getUserByEmail(normalizedEmail);
  }

  if (existing) {
    const previousId = existing.id;
    const updated: PlatformUser = {
      ...existing,
      id: input.id,
      email: normalizedEmail,
      name: input.name ?? existing.name,
      image: input.image ?? existing.image,
      updatedAt: now,
    };
    if (shouldUseSupabase()) {
      if (previousId !== input.id) {
        await supabaseDeleteUser(previousId);
      }
      return supabaseUpsertUser(updated);
    }
    const users = await ensureUsersFile();
    const withoutPrevious =
      previousId !== input.id ? users.filter((user) => user.id !== previousId) : users;
    const index = withoutPrevious.findIndex((user) => user.id === input.id);
    if (index >= 0) {
      withoutPrevious[index] = updated;
    } else {
      withoutPrevious.unshift(updated);
    }
    await writeUsers(withoutPrevious);
    return updated;
  }

  const created: PlatformUser = {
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
  };

  if (shouldUseSupabase()) {
    return supabaseUpsertUser(created);
  }

  const users = await ensureUsersFile();
  users.unshift(created);
  await writeUsers(users);
  return created;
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

  const updated: PlatformUser = {
    ...existing,
    ...patch,
    id: existing.id,
    updatedAt: Date.now(),
  };

  if (shouldUseSupabase()) {
    return supabaseUpsertUser(updated);
  }

  const users = await ensureUsersFile();
  const index = users.findIndex((user) => user.id === userId);
  users[index] = updated;
  await writeUsers(users);
  return updated;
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
