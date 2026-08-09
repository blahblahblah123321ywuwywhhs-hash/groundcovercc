import { NextRequest, NextResponse } from "next/server";
import { emailStartSchema } from "@/lib/auth/email-validation";
import { sendVerificationCodeEmail } from "@/lib/auth/email-send";
import {
  generateVerificationCode,
  storeVerificationCode,
} from "@/lib/auth/verification-store";
import { jsonError, rateLimit, readJsonBody } from "@/lib/security/api-guard";
import { getUserByEmail } from "@/lib/users/registry";

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, undefined, 12);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = emailStartSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Enter a valid email address.");

  const email = parsed.data.email;
  const existing = await getUserByEmail(email);

  if (existing?.passwordHash) {
    return NextResponse.json({ flow: "login" as const });
  }

  const code = generateVerificationCode();
  await storeVerificationCode(email, code);

  try {
    const delivery = await sendVerificationCodeEmail(email, code);
    return NextResponse.json({
      flow: "signup" as const,
      ...(delivery.devMode ? { devCode: code } : {}),
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Could not send verification code.",
      503,
    );
  }
}
