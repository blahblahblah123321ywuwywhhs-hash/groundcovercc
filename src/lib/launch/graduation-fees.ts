import {
  GRADUATION_BIRTHDAY_FEE_SHARE,
  type GraduationBirthdayFeeShareStatus,
} from "@/lib/launch/graduation";
import type { RegisteredLaunch } from "@/lib/launch/types";

export function getBirthdayFeeShareStatus(
  launch: RegisteredLaunch | null | undefined,
  now = Date.now(),
): GraduationBirthdayFeeShareStatus {
  if (!launch?.graduatedAt || !launch.graduationFeeShareEndsAt) {
    return {
      active: false,
      ended: false,
      platformSharePct: GRADUATION_BIRTHDAY_FEE_SHARE.platformSharePct,
      artistSharePct: GRADUATION_BIRTHDAY_FEE_SHARE.artistSharePct,
      endsAt: null,
      daysRemaining: 0,
    };
  }

  const active = now < launch.graduationFeeShareEndsAt;
  const daysRemaining = active
    ? Math.max(0, Math.ceil((launch.graduationFeeShareEndsAt - now) / 86_400_000))
    : 0;

  return {
    active,
    ended: !active,
    platformSharePct: GRADUATION_BIRTHDAY_FEE_SHARE.platformSharePct,
    artistSharePct: GRADUATION_BIRTHDAY_FEE_SHARE.artistSharePct,
    endsAt: launch.graduationFeeShareEndsAt,
    daysRemaining,
  };
}

export function computeBirthdayFeeSplit(feeAmount: number): {
  platformAmount: number;
  artistAmount: number;
} {
  if (!Number.isFinite(feeAmount) || feeAmount <= 0) {
    return { platformAmount: 0, artistAmount: 0 };
  }

  const artistAmount = Math.floor(
    (feeAmount * GRADUATION_BIRTHDAY_FEE_SHARE.artistSharePct) / 100,
  );
  return {
    platformAmount: feeAmount - artistAmount,
    artistAmount,
  };
}

export function graduationFeeShareEndsAt(graduatedAt: number): number {
  return graduatedAt + GRADUATION_BIRTHDAY_FEE_SHARE.durationDays * 86_400_000;
}
