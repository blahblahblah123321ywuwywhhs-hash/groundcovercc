import { NextRequest, NextResponse } from "next/server";
import { emailVerifyCodeSchema } from "@/lib/auth/email-validation";
import {
  consumeVerificationCode,
  createSetupToken,
} from "@/lib/auth/verification-store";
import { jsonError, rateLimit, readJsonBody } from "@/lib/security/api-guard";

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, undefined, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = emailVerifyCodeSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid verification code.");

  const { email, code } = parsed.data;
  const valid = await consumeVerificationCode(email, code);
  if (!valid) return jsonError("Incorrect or expired verification code.");

  const setupToken = await createSetupToken(email);
  return NextResponse.json({ setupToken });
}
