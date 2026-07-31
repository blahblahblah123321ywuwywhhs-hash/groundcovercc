import { getMint } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import { FIXED_TOKEN_SUPPLY, TOKEN_DECIMALS } from "./constants";

export interface OnChainMintVerification {
  mintAuthorityRevoked: boolean;
  freezeDisabled: boolean;
  supplyMatches: boolean;
  decimalsMatch: boolean;
  verified: boolean;
  errors: string[];
}

export async function verifyLaunchMint(
  connection: Connection,
  mintAddress: string,
): Promise<OnChainMintVerification> {
  const errors: string[] = [];

  try {
    const mintInfo = await getMint(connection, new PublicKey(mintAddress));
    const expectedRaw = BigInt(FIXED_TOKEN_SUPPLY) * BigInt(10 ** TOKEN_DECIMALS);

    const mintAuthorityRevoked = mintInfo.mintAuthority === null;
    const freezeDisabled = mintInfo.freezeAuthority === null;
    const supplyMatches = mintInfo.supply === expectedRaw;
    const decimalsMatch = mintInfo.decimals === TOKEN_DECIMALS;

    if (!mintAuthorityRevoked) {
      errors.push("Mint authority is still active — supply can be increased.");
    }
    if (!freezeDisabled) {
      errors.push("Freeze authority is enabled — wallets could be frozen.");
    }
    if (!supplyMatches) {
      errors.push("Token supply does not match the fixed 1B contract.");
    }
    if (!decimalsMatch) {
      errors.push("Token decimals do not match the platform standard.");
    }

    return {
      mintAuthorityRevoked,
      freezeDisabled,
      supplyMatches,
      decimalsMatch,
      verified:
        mintAuthorityRevoked && freezeDisabled && supplyMatches && decimalsMatch,
      errors,
    };
  } catch (error) {
    return {
      mintAuthorityRevoked: false,
      freezeDisabled: false,
      supplyMatches: false,
      decimalsMatch: false,
      verified: false,
      errors: [
        error instanceof Error
          ? error.message
          : "Unable to read mint account on-chain.",
      ],
    };
  }
}
