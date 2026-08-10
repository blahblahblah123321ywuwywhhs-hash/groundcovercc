import { NextRequest, NextResponse } from "next/server";
import { getUserById, getUserByUsername } from "@/lib/users/registry";
import { solanaAddressSchema } from "@/lib/security/validation";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";
import { shortenAddress } from "@/lib/format";
import type { SendRecipient } from "@/lib/send/types";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 30);
  if (limited) return limited;

  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) return jsonError("Recipient is required.", 400);

  const asAddress = solanaAddressSchema.safeParse(query);
  if (asAddress.success) {
    const sender = await getUserById(authResult.session.userId);
    if (sender?.walletAddress === asAddress.data) {
      return jsonError("You cannot send tokens to yourself.", 400);
    }

    const recipient: SendRecipient = {
      walletAddress: asAddress.data,
      username: null,
      name: null,
      image: null,
      displayLabel: shortenAddress(asAddress.data, 6),
    };
    return NextResponse.json({ recipient });
  }

  const username = query.replace(/^@/, "").toLowerCase();
  const user = await getUserByUsername(username);
  if (!user) return jsonError("User not found.", 404);

  if (user.id === authResult.session.userId) {
    return jsonError("You cannot send tokens to yourself.", 400);
  }

  if (!user.walletAddress) {
    return jsonError("This user has not linked a wallet yet.", 409);
  }

  const recipient: SendRecipient = {
    walletAddress: user.walletAddress,
    username: user.username,
    name: user.name,
    image: user.image,
    displayLabel: user.username ? `@${user.username}` : user.name ?? shortenAddress(user.walletAddress, 6),
  };

  return NextResponse.json({ recipient });
}
