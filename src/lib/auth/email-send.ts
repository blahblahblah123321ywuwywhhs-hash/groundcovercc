const RESEND_API = "https://api.resend.com/emails";

export async function sendVerificationCodeEmail(
  email: string,
  code: string,
): Promise<{ delivered: boolean; devMode: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[GroundCover dev] Verification code for ${email}: ${code}`);
      return { delivered: false, devMode: true };
    }
    throw new Error("Email delivery is not configured.");
  }

  const from =
    process.env.AUTH_EMAIL_FROM?.trim() || "GroundCover <onboarding@resend.dev>";

  const response = await fetch(RESEND_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your GroundCover verification code",
      html: `<p>Your GroundCover verification code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you did not request this, you can ignore this email.</p>`,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(body || "Could not send verification email.");
  }

  return { delivered: true, devMode: false };
}
