import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type { Deposit, DepositStatus } from "@/lib/deposits/types";
import { shouldUseSupabase } from "@/lib/supabase/registry-backend";
import {
  supabaseCreateDeposit,
  supabaseGetDepositById,
  supabaseGetDepositByStripeSessionId,
  supabaseListDepositsForUser,
  supabaseSumDepositTotalsSince,
  supabaseUpdateDeposit,
} from "@/lib/supabase/deposits-store";

const LOCAL_FILE = path.join(process.cwd(), "data", "deposits.json");
const SERVERLESS_FILE = path.join("/tmp", "groundcover", "deposits.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function getFilePath(): string {
  return isLocalDev() ? LOCAL_FILE : SERVERLESS_FILE;
}

async function readDepositsFile(): Promise<Deposit[]> {
  try {
    const raw = await fs.readFile(getFilePath(), "utf-8");
    return JSON.parse(raw) as Deposit[];
  } catch {
    return [];
  }
}

async function writeDepositsFile(deposits: Deposit[]): Promise<void> {
  const filePath = getFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(deposits, null, 2), "utf-8");
}

export async function createDeposit(
  input: Omit<Deposit, "id" | "createdAt" | "paidAt" | "completedAt">,
): Promise<Deposit> {
  const deposit: Deposit = {
    ...input,
    id: randomUUID(),
    createdAt: Date.now(),
    paidAt: null,
    completedAt: null,
  };

  if (shouldUseSupabase()) {
    return supabaseCreateDeposit(deposit);
  }

  const deposits = await readDepositsFile();
  deposits.unshift(deposit);
  await writeDepositsFile(deposits);
  return deposit;
}

export async function getDepositById(id: string): Promise<Deposit | null> {
  if (shouldUseSupabase()) {
    return supabaseGetDepositById(id);
  }
  const deposits = await readDepositsFile();
  return deposits.find((entry) => entry.id === id) ?? null;
}

export async function getDepositByStripeSessionId(sessionId: string): Promise<Deposit | null> {
  if (shouldUseSupabase()) {
    return supabaseGetDepositByStripeSessionId(sessionId);
  }
  const deposits = await readDepositsFile();
  return deposits.find((entry) => entry.stripeSessionId === sessionId) ?? null;
}

export async function getDepositByPaymentIntentId(
  paymentIntentId: string,
): Promise<Deposit | null> {
  if (shouldUseSupabase()) {
    const { supabaseGetDepositByPaymentIntentId } = await import(
      "@/lib/supabase/deposits-store"
    );
    return supabaseGetDepositByPaymentIntentId(paymentIntentId);
  }
  const deposits = await readDepositsFile();
  return deposits.find((entry) => entry.stripePaymentIntentId === paymentIntentId) ?? null;
}

export async function updateDeposit(
  id: string,
  patch: Partial<
    Pick<
      Deposit,
      | "status"
      | "stripeSessionId"
      | "stripePaymentIntentId"
      | "txSignature"
      | "failureReason"
      | "paidAt"
      | "completedAt"
    >
  >,
): Promise<Deposit | null> {
  if (shouldUseSupabase()) {
    return supabaseUpdateDeposit(id, patch);
  }

  const deposits = await readDepositsFile();
  const index = deposits.findIndex((entry) => entry.id === id);
  if (index < 0) return null;

  deposits[index] = { ...deposits[index], ...patch };
  await writeDepositsFile(deposits);
  return deposits[index];
}

export async function listDepositsForUser(userId: string, limit = 20): Promise<Deposit[]> {
  if (shouldUseSupabase()) {
    return supabaseListDepositsForUser(userId, limit);
  }
  const deposits = await readDepositsFile();
  return deposits.filter((entry) => entry.userId === userId).slice(0, limit);
}

export async function sumDepositTotalsSince(userId: string, sinceMs: number): Promise<number> {
  if (shouldUseSupabase()) {
    return supabaseSumDepositTotalsSince(userId, sinceMs);
  }

  const countable = new Set<DepositStatus>(["pending", "paid", "fulfilling", "completed"]);
  const deposits = await readDepositsFile();
  return deposits
    .filter((entry) => entry.userId === userId && entry.createdAt >= sinceMs)
    .filter((entry) => countable.has(entry.status))
    .reduce((sum, entry) => sum + entry.totalUsdCents, 0);
}
