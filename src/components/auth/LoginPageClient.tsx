"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Shield } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { EmailLoginWizard } from "@/components/auth/EmailLoginWizard";
import { OAuthSignInButtons } from "@/components/auth/OAuthSignInButtons";
import { BRAND_NAME } from "@/lib/constants";
import type { OAuthProviderId } from "@/lib/auth/oauth-providers";
import { useIsNativeApp } from "@/lib/native/platform";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  Configuration:
    "Server auth is misconfigured. Check AUTH_SECRET and OAuth keys on Vercel, then redeploy.",
  CredentialsSignin: "Invalid email or password.",
  AccessDenied: "Sign-in was denied.",
  Default: "Sign-in failed. Try again.",
};

interface LoginPageClientProps {
  oauthProviders: OAuthProviderId[];
}

export function LoginPageClient({ oauthProviders }: LoginPageClientProps) {
  const searchParams = useSearchParams();
  const isNative = useIsNativeApp();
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
          <BrandLogo size="login" variant="auto" priority className="mb-5" />
          <h1 className="text-2xl font-bold text-zinc-100">{BRAND_NAME}</h1>
          <p className="mt-2 text-sm text-zinc-500">
            {isNative
              ? "Follow rappers. Discover coins. Stack what you like."
              : "Sign in or create an account"}
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-200">
            {errorMessage}
          </div>
        )}

        <EmailLoginWizard />

        {oauthProviders.length > 0 && (
          <>
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-purple-900/30" />
              <span className="text-xs uppercase tracking-wide text-zinc-600">or</span>
              <div className="h-px flex-1 bg-purple-900/30" />
            </div>

            <OAuthSignInButtons providers={oauthProviders} />
          </>
        )}

        <div className="mt-6 flex items-start gap-2 rounded-lg border border-purple-900/25 bg-zinc-900/40 p-3 text-xs leading-relaxed text-zinc-500">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-violet-500/80" />
          <p>
            {isNative
              ? "Memecoins are risky — only spend what you're cool losing."
              : "Your session is stored in a secure, HttpOnly cookie. Account details are never placed in the URL."}
          </p>
        </div>

        {!isNative && (
          <p className="mt-4 text-center text-xs text-zinc-600">
            Are you an artist, or producer?{" "}
            <Link href="/select-mode" className="text-violet-400 hover:underline">
              Click here.
            </Link>
          </p>
        )}

        <p className="mt-3 text-center text-xs text-zinc-600">
          <Link href="/privacy" className="hover:text-zinc-400">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}
