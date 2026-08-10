import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type {
  BeatSnippet,
  BeatSnippetPublic,
  CreateBeatSnippetInput,
  SnippetBid,
} from "./types";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_SNIPPETS_FILE = path.join(LOCAL_DATA_DIR, "snippets.json");
const LOCAL_BIDS_FILE = path.join(LOCAL_DATA_DIR, "snippet-bids.json");
const SERVERLESS_DIR = path.join("/tmp", "groundcover");
const SERVERLESS_SNIPPETS_FILE = path.join(SERVERLESS_DIR, "snippets.json");
const SERVERLESS_BIDS_FILE = path.join(SERVERLESS_DIR, "snippet-bids.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function snippetsPath(): string {
  return isLocalDev() ? LOCAL_SNIPPETS_FILE : SERVERLESS_SNIPPETS_FILE;
}

function bidsPath(): string {
  return isLocalDev() ? LOCAL_BIDS_FILE : SERVERLESS_BIDS_FILE;
}

async function readJsonFile<T>(filePath: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

async function writeJsonFile<T>(filePath: string, data: T[]): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

async function readSnippets(): Promise<BeatSnippet[]> {
  return readJsonFile<BeatSnippet>(snippetsPath());
}

async function writeSnippets(snippets: BeatSnippet[]): Promise<void> {
  await writeJsonFile(snippetsPath(), snippets);
}

async function readBids(): Promise<SnippetBid[]> {
  return readJsonFile<SnippetBid>(bidsPath());
}

async function writeBids(bids: SnippetBid[]): Promise<void> {
  await writeJsonFile(bidsPath(), bids);
}

function refreshSnippetStatus(snippet: BeatSnippet, now = Date.now()): BeatSnippet {
  if (snippet.status === "live" && snippet.biddingEndsAt <= now) {
    return { ...snippet, status: "closed", updatedAt: now };
  }
  return snippet;
}

function attachBidStats(
  snippet: BeatSnippet,
  bids: SnippetBid[],
): BeatSnippetPublic {
  const snippetBids = bids.filter((bid) => bid.snippetId === snippet.id);
  const topBidSol = snippetBids.reduce((max, bid) => Math.max(max, bid.amountSol), 0);
  return {
    ...snippet,
    topBidSol,
    bidCount: snippetBids.length,
  };
}

export async function listBeatSnippets(): Promise<BeatSnippetPublic[]> {
  const now = Date.now();
  const [snippets, bids] = await Promise.all([readSnippets(), readBids()]);
  const refreshed = snippets.map((snippet) => refreshSnippetStatus(snippet, now));
  const changed = refreshed.some((snippet, index) => snippet.status !== snippets[index]?.status);
  if (changed) await writeSnippets(refreshed);

  return refreshed
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((snippet) => attachBidStats(snippet, bids));
}

export async function getBeatSnippetById(id: string): Promise<BeatSnippetPublic | null> {
  const snippets = await listBeatSnippets();
  return snippets.find((snippet) => snippet.id === id) ?? null;
}

export async function createBeatSnippet(
  input: CreateBeatSnippetInput,
  artist: {
    userId: string;
    name: string;
    username: string | null;
    image: string | null;
  },
): Promise<BeatSnippetPublic> {
  const snippets = await readSnippets();
  const now = Date.now();
  const snippet: BeatSnippet = {
    id: randomUUID(),
    artistUserId: artist.userId,
    artistName: artist.name,
    artistUsername: artist.username,
    artistImage: artist.image,
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    kind: input.kind,
    audioDataUrl: input.audioDataUrl,
    durationMs: input.durationMs,
    cropStartMs: input.cropStartMs,
    cropEndMs: input.cropEndMs,
    biddingEndsAt: now + input.biddingHours * 3_600_000,
    status: "live",
    createdAt: now,
    updatedAt: now,
  };

  snippets.unshift(snippet);
  await writeSnippets(snippets);
  return attachBidStats(snippet, await readBids());
}

export async function deleteBeatSnippet(id: string, userId: string): Promise<boolean> {
  const snippets = await readSnippets();
  const index = snippets.findIndex(
    (snippet) => snippet.id === id && snippet.artistUserId === userId,
  );
  if (index < 0) return false;

  snippets.splice(index, 1);
  await writeSnippets(snippets);

  const bids = await readBids();
  const filtered = bids.filter((bid) => bid.snippetId !== id);
  if (filtered.length !== bids.length) {
    await writeBids(filtered);
  }

  return true;
}

export async function listSnippetBids(snippetId: string): Promise<SnippetBid[]> {
  const bids = await readBids();
  return bids
    .filter((bid) => bid.snippetId === snippetId)
    .sort((a, b) => b.amountSol - a.amountSol || b.createdAt - a.createdAt);
}

export async function createSnippetBid(
  snippetId: string,
  input: { amountSol: number },
  bidder: {
    userId: string;
    name: string;
    username: string | null;
  },
): Promise<{ bid: SnippetBid; snippet: BeatSnippetPublic; previousTopSol: number }> {
  const snippets = await readSnippets();
  const index = snippets.findIndex((snippet) => snippet.id === snippetId);
  if (index < 0) throw new Error("Snippet not found.");

  const now = Date.now();
  let snippet = refreshSnippetStatus(snippets[index], now);
  if (snippet.status !== "live") throw new Error("Bidding is closed for this drop.");
  if (snippet.biddingEndsAt <= now) {
    snippet = { ...snippet, status: "closed", updatedAt: now };
    snippets[index] = snippet;
    await writeSnippets(snippets);
    throw new Error("Bidding is closed for this drop.");
  }

  const bids = await readBids();
  const existing = bids.filter((bid) => bid.snippetId === snippetId);
  const previousTopSol = existing.reduce((max, bid) => Math.max(max, bid.amountSol), 0);

  if (input.amountSol <= previousTopSol) {
    throw new Error(`Bid must be higher than ${previousTopSol} SOL.`);
  }

  const bid: SnippetBid = {
    id: randomUUID(),
    snippetId,
    bidderUserId: bidder.userId,
    bidderName: bidder.name,
    bidderUsername: bidder.username,
    amountSol: input.amountSol,
    createdAt: now,
  };

  bids.unshift(bid);
  await writeBids(bids);

  return {
    bid,
    snippet: attachBidStats(snippet, bids),
    previousTopSol,
  };
}
