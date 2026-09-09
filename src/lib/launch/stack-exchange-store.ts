import { readJsonArray, writeJsonArray } from "@/lib/storage/json-file";
import {
  getRapForMint,
  recordRapSale,
  type RapSnapshot,
} from "@/lib/launch/rap";
import {
  getRapBand,
  maxOpenStackListings,
  resolveStackExchangeTier,
  type StackExchangeTier,
} from "@/lib/launch/stack-exchange";
import type { RegisteredLaunch } from "@/lib/launch/types";
import { isStackExchangeEscrowEnabled } from "@/lib/stack-exchange/escrow-config";

const LISTINGS_FILE = "stack-exchange-listings.json";

export interface StackListing {
  id: string;
  mint: string;
  sellerWallet: string;
  tokenAmount: string;
  askPriceSol: number;
  rapSolPerToken: number;
  tier: StackExchangeTier;
  note?: string;
  createdAt: number;
  status: "open" | "filled" | "cancelled";
  escrow?: boolean;
  depositSignature?: string;
  buyerWallet?: string;
  paymentSignature?: string;
  settlementSignature?: string;
  filledAt?: number;
}

export type ListingValidationResult =
  | { ok: true; rap: RapSnapshot }
  | { ok: false; reason: string };

export async function listAllStackListings(): Promise<StackListing[]> {
  return readJsonArray<StackListing>(LISTINGS_FILE);
}

export async function listFilledStackListings(): Promise<StackListing[]> {
  const rows = await listAllStackListings();
  return rows
    .filter((row) => row.status === "filled")
    .sort((a, b) => (b.filledAt ?? b.createdAt) - (a.filledAt ?? a.createdAt));
}

export async function listOpenListingsForMint(mint: string): Promise<StackListing[]> {
  const rows = await readJsonArray<StackListing>(LISTINGS_FILE);
  return rows
    .filter((row) => row.mint === mint && row.status === "open")
    .sort((a, b) => a.askPriceSol - b.askPriceSol);
}

export async function countOpenListingsForSeller(mint: string, sellerWallet: string): Promise<number> {
  const rows = await readJsonArray<StackListing>(LISTINGS_FILE);
  return rows.filter(
    (row) => row.mint === mint && row.sellerWallet === sellerWallet && row.status === "open",
  ).length;
}

export async function getListingById(id: string): Promise<StackListing | null> {
  const rows = await readJsonArray<StackListing>(LISTINGS_FILE);
  return rows.find((row) => row.id === id) ?? null;
}

export function validateListingAsk(params: {
  launch: RegisteredLaunch;
  tokenAmount: string;
  askPriceSol: number;
  rap: RapSnapshot;
  now?: number;
}): ListingValidationResult {
  const tier = resolveStackExchangeTier(params.launch, params.now);
  if (tier === "none") {
    return { ok: false, reason: "Stack Exchange opens one week after launch." };
  }

  const amount = BigInt(params.tokenAmount);
  if (amount <= BigInt(0)) {
    return { ok: false, reason: "Token amount must be greater than zero." };
  }

  const band = getRapBand(tier);
  const impliedSolPerToken = params.askPriceSol / Number(amount);
  const minSol = params.rap.rapSolPerToken * band.minMultiple;
  const maxSol = params.rap.rapSolPerToken * band.maxMultiple;

  if (impliedSolPerToken < minSol || impliedSolPerToken > maxSol) {
    return {
      ok: false,
      reason: `Price must stay within RAP band (${band.minMultiple}×–${band.maxMultiple}×). RAP ≈ ${params.rap.rapSolPerToken.toExponential(3)} SOL/token.`,
    };
  }

  return { ok: true, rap: params.rap };
}

export async function createStackListing(params: {
  launch: RegisteredLaunch;
  sellerWallet: string;
  tokenAmount: string;
  askPriceSol: number;
  referencePriceUsd: number;
  note?: string;
  depositSignature?: string;
  now?: number;
}): Promise<{ listing: StackListing } | { error: string }> {
  const now = params.now ?? Date.now();
  const tier = resolveStackExchangeTier(params.launch, now);
  if (tier === "none") {
    return { error: "Stack Exchange opens one week after launch." };
  }

  const openCount = await countOpenListingsForSeller(params.launch.mint, params.sellerWallet);
  const maxOpen = maxOpenStackListings(tier);
  if (openCount >= maxOpen) {
    return {
      error: `You already have ${maxOpen} open listing${maxOpen === 1 ? "" : "s"} on this coin.`,
    };
  }

  const rap = await getRapForMint({
    mint: params.launch.mint,
    referencePriceUsd: params.referencePriceUsd,
  });

  const validation = validateListingAsk({
    launch: params.launch,
    tokenAmount: params.tokenAmount,
    askPriceSol: params.askPriceSol,
    rap,
    now,
  });

  if (!validation.ok) return { error: validation.reason };

  const rows = await readJsonArray<StackListing>(LISTINGS_FILE);
  const escrow = isStackExchangeEscrowEnabled();
  if (escrow && !params.depositSignature) {
    return { error: "Deposit tokens to escrow before listing." };
  }

  const listing: StackListing = {
    id: `stack-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mint: params.launch.mint,
    sellerWallet: params.sellerWallet,
    tokenAmount: params.tokenAmount,
    askPriceSol: params.askPriceSol,
    rapSolPerToken: validation.rap.rapSolPerToken,
    tier,
    note: params.note,
    createdAt: now,
    status: "open",
    escrow,
    depositSignature: params.depositSignature,
  };

  rows.push(listing);
  await writeJsonArray(LISTINGS_FILE, rows);
  return { listing };
}

export async function cancelStackListing(id: string, sellerWallet: string): Promise<boolean> {
  const rows = await readJsonArray<StackListing>(LISTINGS_FILE);
  const index = rows.findIndex((row) => row.id === id && row.sellerWallet === sellerWallet);
  if (index < 0) return false;
  rows[index] = { ...rows[index], status: "cancelled" };
  await writeJsonArray(LISTINGS_FILE, rows);
  return true;
}

export async function fulfillStackListing(params: {
  id: string;
  buyerWallet: string;
  paymentSignature: string;
  settlementSignature?: string;
}): Promise<{ listing: StackListing } | { error: string }> {
  const rows = await readJsonArray<StackListing>(LISTINGS_FILE);
  const index = rows.findIndex((row) => row.id === params.id && row.status === "open");
  if (index < 0) return { error: "Listing not found or already filled." };

  const listing = rows[index];
  if (listing.sellerWallet === params.buyerWallet) {
    return { error: "You cannot buy your own listing." };
  }

  const filledAt = Date.now();
  const updated: StackListing = {
    ...listing,
    status: "filled",
    buyerWallet: params.buyerWallet,
    paymentSignature: params.paymentSignature,
    settlementSignature: params.settlementSignature,
    filledAt,
  };

  rows[index] = updated;
  await writeJsonArray(LISTINGS_FILE, rows);

  await recordRapSale({
    mint: listing.mint,
    tokenAmount: listing.tokenAmount,
    solPaid: listing.askPriceSol,
  });

  return { listing: updated };
}

/** Backwards-compatible alias for antique offers. */
export type AntiqueOffer = StackListing;

export async function listOpenOffersForMint(mint: string): Promise<AntiqueOffer[]> {
  return listOpenListingsForMint(mint);
}

export async function createAntiqueOffer(
  entry: Omit<AntiqueOffer, "id" | "createdAt" | "status" | "rapSolPerToken" | "tier"> & {
    referencePriceUsd: number;
  },
  launch: RegisteredLaunch,
): Promise<AntiqueOffer> {
  const result = await createStackListing({
    launch,
    sellerWallet: entry.sellerWallet,
    tokenAmount: entry.tokenAmount,
    askPriceSol: entry.askPriceSol,
    referencePriceUsd: entry.referencePriceUsd,
    note: entry.note,
  });
  if ("error" in result) throw new Error(result.error);
  return result.listing;
}

export async function cancelAntiqueOffer(id: string, sellerWallet: string): Promise<boolean> {
  return cancelStackListing(id, sellerWallet);
}
