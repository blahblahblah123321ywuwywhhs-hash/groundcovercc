import { promises as fs } from "fs";
import path from "path";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const SERVERLESS_DIR = path.join("/tmp", "groundcover");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

export function dataFilePath(filename: string): string {
  return isLocalDev()
    ? path.join(LOCAL_DATA_DIR, filename)
    : path.join(SERVERLESS_DIR, filename);
}

export async function readJsonArray<T>(filename: string): Promise<T[]> {
  const filePath = dataFilePath(filename);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

export async function writeJsonArray<T>(filename: string, data: T[]): Promise<void> {
  const filePath = dataFilePath(filename);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export async function readJsonObject<T>(filename: string, fallback: T): Promise<T> {
  const filePath = dataFilePath(filename);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJsonObject<T>(filename: string, data: T): Promise<void> {
  const filePath = dataFilePath(filename);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}
