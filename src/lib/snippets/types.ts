export type BeatSnippetKind = "beat" | "snippet";
export type BeatSnippetStatus = "live" | "closed";

export interface BeatSnippet {
  id: string;
  artistUserId: string;
  artistName: string;
  artistUsername: string | null;
  artistImage: string | null;
  title: string;
  description?: string;
  kind: BeatSnippetKind;
  audioDataUrl: string;
  durationMs: number;
  cropStartMs: number;
  cropEndMs: number;
  biddingEndsAt: number;
  status: BeatSnippetStatus;
  createdAt: number;
  updatedAt: number;
}

export interface SnippetBid {
  id: string;
  snippetId: string;
  bidderUserId: string;
  bidderName: string;
  bidderUsername: string | null;
  amountSol: number;
  createdAt: number;
}

export interface BeatSnippetPublic extends BeatSnippet {
  topBidSol: number;
  bidCount: number;
}

export interface CreateBeatSnippetInput {
  title: string;
  description?: string;
  kind: BeatSnippetKind;
  audioDataUrl: string;
  durationMs: number;
  cropStartMs: number;
  cropEndMs: number;
  biddingHours: number;
}

export interface CreateSnippetBidInput {
  amountSol: number;
}

export const BIDDING_HOUR_OPTIONS = [24, 48, 72, 168] as const;

export const MAX_SNIPPET_DURATION_MS = 60_000;
export const MAX_AUDIO_DATA_URL_LENGTH = 2_800_000;
