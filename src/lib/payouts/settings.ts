import { promises as fs } from "fs";
import path from "path";

export interface PayoutSettings {
  stripeAccountId?: string;
  updatedAt?: number;
  updatedBy?: string;
}

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_PAYOUTS_FILE = path.join(LOCAL_DATA_DIR, "payouts.json");
const SERVERLESS_DATA_DIR = path.join("/tmp", "groundcover");
const SERVERLESS_PAYOUTS_FILE = path.join(SERVERLESS_DATA_DIR, "payouts.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function getPayoutsFilePath(): string {
  return isLocalDev() ? LOCAL_PAYOUTS_FILE : SERVERLESS_PAYOUTS_FILE;
}

async function readSettings(): Promise<PayoutSettings> {
  const filePath = getPayoutsFilePath();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as PayoutSettings;
  } catch {
    return {};
  }
}

async function writeSettings(settings: PayoutSettings): Promise<void> {
  const filePath = getPayoutsFilePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(settings, null, 2), "utf-8");
}

export async function getPayoutSettings(): Promise<PayoutSettings> {
  return readSettings();
}

export async function saveStripeAccountId(
  stripeAccountId: string,
  updatedBy: string,
): Promise<PayoutSettings> {
  const settings: PayoutSettings = {
    ...(await readSettings()),
    stripeAccountId,
    updatedAt: Date.now(),
    updatedBy,
  };
  await writeSettings(settings);
  return settings;
}
