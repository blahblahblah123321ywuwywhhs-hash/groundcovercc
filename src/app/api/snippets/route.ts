import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import {
  createBeatSnippet,
  deleteBeatSnippet,
  listBeatSnippets,
} from "@/lib/snippets/store";
import {
  BIDDING_HOUR_OPTIONS,
  MAX_AUDIO_DATA_URL_LENGTH,
  MAX_SNIPPET_DURATION_MS,
} from "@/lib/snippets/types";
import { getUserById } from "@/lib/users/registry";
import {
  jsonError,
  MAX_SNIPPET_BODY_BYTES,
  rateLimit,
  readJsonBody,
  requireProducerDevMode,
} from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, undefined, 120);
  if (limited) return limited;

  const snippets = await listBeatSnippets();
  return NextResponse.json({ snippets });
}

const createSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional(),
  kind: z.enum(["beat", "snippet"]),
  audioDataUrl: z
    .string()
    .trim()
    .startsWith("data:audio/")
    .max(MAX_AUDIO_DATA_URL_LENGTH),
  durationMs: z.number().int().min(500).max(MAX_SNIPPET_DURATION_MS),
  cropStartMs: z.number().int().min(0),
  cropEndMs: z.number().int().min(500),
  biddingHours: z.coerce
    .number()
    .int()
    .refine((value) => (BIDDING_HOUR_OPTIONS as readonly number[]).includes(value), {
      message: "Invalid bidding window.",
    }),
});

export async function POST(request: NextRequest) {
  const devResult = await requireProducerDevMode();
  if (!devResult.ok) return devResult.response;

  const limited = rateLimit(request, devResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request, MAX_SNIPPET_BODY_BYTES);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid beat announcement payload.");
  }

  if (parsed.data.cropEndMs <= parsed.data.cropStartMs) {
    return jsonError("Crop end must be after crop start.");
  }

  const session = await auth();
  const user = await getUserById(devResult.session.userId);

  const snippet = await createBeatSnippet(parsed.data, {
    userId: devResult.session.userId,
    name: user?.name ?? session?.user?.name ?? "Rap Dev",
    username: user?.username ?? session?.user?.username ?? null,
    image: user?.image ?? session?.user?.image ?? null,
  });

  return NextResponse.json({ snippet }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const devResult = await requireProducerDevMode();
  if (!devResult.ok) return devResult.response;

  const limited = rateLimit(request, devResult.session.userId, 20);
  if (limited) return limited;

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) return jsonError("Missing snippet id.");

  const removed = await deleteBeatSnippet(id, devResult.session.userId);
  if (!removed) return jsonError("Beat announcement not found.", 404);

  return NextResponse.json({ ok: true });
}
