import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { getRpcConnection } from "@/lib/solana";

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address")?.trim();
  if (!address) {
    return NextResponse.json({ error: "Missing address." }, { status: 400 });
  }

  try {
    const publicKey = new PublicKey(address);
    const lamports = await getRpcConnection().getBalance(publicKey, "confirmed");
    return NextResponse.json({
      lamports,
      sol: lamports / 1_000_000_000,
    });
  } catch {
    return NextResponse.json({ error: "Could not fetch balance." }, { status: 502 });
  }
}
