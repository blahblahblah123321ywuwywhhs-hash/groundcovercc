import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createSnippetBid, listSnippetBids } from "@/lib/snippets/store";
import { getUserById } from "@/lib/users/registry";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const bids = await listSnippetBids(id);
  return NextResponse.json({ bids });
}

const bidSchema = z.object({
  amountSol: z.number().finite().min(0.01).max(10_000),
});

export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 30);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = bidSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid bid amount.");

  const session = await auth();
  const user = await getUserById(authResult.session.userId);
  const { id } = await params;

  try {
    const result = await createSnippetBid(
      id,
      { amountSol: parsed.data.amountSol },
      {
        userId: authResult.session.userId,
        name: user?.name ?? session?.user?.name ?? "Bidder",
        username: user?.username ?? session?.user?.username ?? null,
      },
    );

    return NextResponse.json({
      bid: result.bid,
      snippet: result.snippet,
      previousTopSol: result.previousTopSol,
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Bid failed.", 400);
  }
}
