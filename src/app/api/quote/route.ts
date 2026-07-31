import { NextRequest, NextResponse } from "next/server";
import { getSwapQuote } from "@/lib/jupiter";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";
import { quoteQuerySchema } from "@/lib/security/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 30);
  if (limited) return limited;

  const parsed = quoteQuerySchema.safeParse({
    inputMint: request.nextUrl.searchParams.get("inputMint"),
    outputMint: request.nextUrl.searchParams.get("outputMint"),
    amount: request.nextUrl.searchParams.get("amount"),
    slippageBps: request.nextUrl.searchParams.get("slippageBps") ?? "100",
  });

  if (!parsed.success) {
    return jsonError("Invalid quote parameters");
  }

  try {
    const quote = await getSwapQuote(parsed.data);

    if (!quote) {
      return NextResponse.json({ error: "No route found" }, { status: 404 });
    }

    return NextResponse.json({ quote });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Quote failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
