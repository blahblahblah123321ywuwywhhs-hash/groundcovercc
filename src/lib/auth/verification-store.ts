import { createHash, randomBytes, randomInt } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { normalizeEmail } from "@/lib/auth/email-normalize";

const CODE_TTL_MS = 10 * 60 * 1000;
const SETUP_TTL_MS = 15 * 60 * 1000;

interface StoredVerificationCode {
  email: string;
  codeHash: string;
  expiresAt: number;
}

interface StoredSetupToken {
  email: string;
  tokenHash: string;
  expiresAt: number;
}

interface AuthScratchFile {
  codes: StoredVerificationCode[];
  setupTokens: StoredSetupToken[];
}

const LOCAL_FILE = path.join(process.cwd(), "data", "auth-scratch.json");
const SERVERLESS_FILE = path.join("/tmp", "groundcover", "auth-scratch.json");

function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function scratchFilePath(): string {
  return isLocalDev() ? LOCAL_FILE : SERVERLESS_FILE;
}

async function readScratch(): Promise<AuthScratchFile> {
  const filePath = scratchFilePath();

  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as AuthScratchFile;
  } catch {
    return { codes: [], setupTokens: [] };
  }
}

async function writeScratch(data: AuthScratchFile): Promise<void> {
  const filePath = scratchFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

function pruneScratch(data: AuthScratchFile): AuthScratchFile {
  const now = Date.now();
  return {
    codes: data.codes.filter((entry) => entry.expiresAt > now),
    setupTokens: data.setupTokens.filter((entry) => entry.expiresAt > now),
  };
}

export function generateVerificationCode(): string {
  return String(randomInt(100000, 1000000));
}

export async function storeVerificationCode(email: string, code: string): Promise<void> {
  const normalized = normalizeEmail(email);
  const scratch = pruneScratch(await readScratch());

  scratch.codes = scratch.codes.filter((entry) => entry.email !== normalized);
  scratch.codes.push({
    email: normalized,
    codeHash: hashValue(code),
    expiresAt: Date.now() + CODE_TTL_MS,
  });

  await writeScratch(scratch);
}

export async function consumeVerificationCode(
  email: string,
  code: string,
): Promise<boolean> {
  const normalized = normalizeEmail(email);
  const scratch = pruneScratch(await readScratch());
  const index = scratch.codes.findIndex((entry) => entry.email === normalized);

  if (index < 0) return false;

  const entry = scratch.codes[index];
  if (entry.expiresAt <= Date.now()) {
    scratch.codes.splice(index, 1);
    await writeScratch(scratch);
    return false;
  }

  const matches = entry.codeHash === hashValue(code.trim());
  if (!matches) return false;

  scratch.codes.splice(index, 1);
  await writeScratch(scratch);
  return true;
}

export async function createSetupToken(email: string): Promise<string> {
  const normalized = normalizeEmail(email);
  const token = randomBytes(32).toString("hex");
  const scratch = pruneScratch(await readScratch());

  scratch.setupTokens = scratch.setupTokens.filter((entry) => entry.email !== normalized);
  scratch.setupTokens.push({
    email: normalized,
    tokenHash: hashValue(token),
    expiresAt: Date.now() + SETUP_TTL_MS,
  });

  await writeScratch(scratch);
  return token;
}

export async function consumeSetupToken(email: string, token: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  const scratch = pruneScratch(await readScratch());
  const index = scratch.setupTokens.findIndex((entry) => entry.email === normalized);

  if (index < 0) return false;

  const entry = scratch.setupTokens[index];
  if (entry.expiresAt <= Date.now() || entry.tokenHash !== hashValue(token)) {
    return false;
  }

  scratch.setupTokens.splice(index, 1);
  await writeScratch(scratch);
  return true;
}
