import { computeBirthdayFeeSplit, getBirthdayFeeShareStatus } from "@/lib/launch/graduation-fees";
import { recordGraduationFeeAccrual } from "@/lib/launch/graduation-fee-ledger";
import { getLaunchByMint } from "@/lib/launch/registry";
import { getFeeMintForSide } from "@/lib/platform-fee";

export async function recordGraduationFeeFromSwap(params: {
  mint: string;
  side: "buy" | "sell";
  feeAmount: string;
  signature: string;
}): Promise<{ recorded: boolean; artistAmount?: string }> {
  const launch = await getLaunchByMint(params.mint);
  const status = getBirthdayFeeShareStatus(launch);
  if (!launch || !status.active) {
    return { recorded: false };
  }

  const totalFee = Number(params.feeAmount);
  if (!Number.isFinite(totalFee) || totalFee <= 0) {
    return { recorded: false };
  }

  const { platformAmount, artistAmount } = computeBirthdayFeeSplit(totalFee);
  if (artistAmount <= 0) {
    return { recorded: false };
  }

  await recordGraduationFeeAccrual({
    mint: launch.mint,
    artistWallet: launch.artistWallet,
    artistUserId: launch.ownerUserId,
    signature: params.signature,
    side: params.side,
    feeMint: getFeeMintForSide(params.side, launch.mint),
    totalFeeAmount: String(totalFee),
    artistFeeAmount: String(artistAmount),
    platformFeeAmount: String(platformAmount),
  });

  return { recorded: true, artistAmount: String(artistAmount) };
}
