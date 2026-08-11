import { Suspense } from "react";
import { LoginPageClient } from "@/components/auth/LoginPageClient";
import { getEnabledOAuthProviders } from "@/lib/auth/oauth-providers";

function LoginFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#030305] text-sm text-zinc-500">
      Loading sign-in…
    </div>
  );
}

export default function LoginPage() {
  const oauthProviders = getEnabledOAuthProviders();

  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginPageClient oauthProviders={oauthProviders} />
    </Suspense>
  );
}
