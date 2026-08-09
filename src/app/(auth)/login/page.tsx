"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Shield } from "lucide-react";
import { BRAND_NAME } from "@/lib/constants";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  Configuration:
    "Server auth is misconfigured. Check AUTH_SECRET and Google credentials on Vercel, then redeploy.",
  AccessDenied: "Google sign-in was denied. If the app is in Testing mode, add your Gmail as a test user.",
  OAuthSignin: "Could not start Google sign-in. Check Authorized JavaScript origins in Google Cloud.",
  OAuthCallback:
    "Google callback failed. Confirm the redirect URI exactly matches /api/auth/callback/google on your Vercel URL.",
  OAuthAccountNotLinked:
    "This Google account is not linked. Try the same account you used before.",
  Default: "Sign-in failed. Try again or check Google OAuth settings.",
};

export default function LoginPage() {
  const searchParams = useSearchParams();
  const authError = searchParams.get("error");
  const errorMessage = authError
    ? (AUTH_ERROR_MESSAGES[authError] ?? AUTH_ERROR_MESSAGES.Default)
    : null;

  return (
    <div
      className="select-none flex min-h-screen items-center justify-center bg-[#030305] px-4"
      onCopy={(event) => event.preventDefault()}
    >
      <div className="w-full max-w-md rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-8 shadow-2xl shadow-black/40">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="relative mb-4 h-14 w-14 overflow-hidden rounded-xl">
            <Image
              src="/brand/groundcover-logo.png"
              alt={BRAND_NAME}
              fill
              className="object-cover"
              priority
            />
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">{BRAND_NAME}</h1>
          <p className="mt-2 text-sm text-zinc-500">Sign in to continue</p>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-200">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={() => signIn("google", { callbackUrl: "/select-mode" })}
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-purple-900/30 bg-zinc-900/80 px-4 py-3.5 text-sm font-medium text-zinc-100 transition hover:border-violet-500/40 hover:bg-violet-500/10"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </button>

        <div className="mt-6 flex items-start gap-2 rounded-lg border border-purple-900/25 bg-zinc-900/40 p-3 text-xs leading-relaxed text-zinc-500">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-violet-500/80" />
          <p>
            Your session is stored in a secure, HttpOnly cookie. Account details
            are never placed in the URL.
          </p>
        </div>
      </div>
    </div>
  );
}
