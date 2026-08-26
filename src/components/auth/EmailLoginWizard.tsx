"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, Mail, Lock, KeyRound } from "lucide-react";
import { cn } from "@/lib/utils";

type Step = "form" | "code";

export function EmailLoginWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finishSignIn = async (nextPassword: string) => {
    const result = await signIn("credentials", {
      email,
      password: nextPassword,
      redirect: false,
    });

    if (result?.error) {
      setError("Could not sign in. Check your email and password.");
      return;
    }

    router.push("/");
    router.refresh();
  };

  const submitForm = async () => {
    setError(null);

    if (!showPassword) {
      if (email.trim().length < 5) {
        setError("Enter a valid email address.");
        return;
      }
      setShowPassword(true);
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    setDevCode(null);

    try {
      const response = await fetch("/api/auth/email/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = (await response.json()) as {
        flow?: "login" | "signup";
        devCode?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(json.error ?? "Could not continue with that email.");
      }

      if (json.flow === "login") {
        await finishSignIn(password);
        return;
      }

      if (json.devCode) setDevCode(json.devCode);
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue with that email.");
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async () => {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/email/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const json = (await response.json()) as { setupToken?: string; error?: string };

      if (!response.ok || !json.setupToken) {
        throw new Error(json.error ?? "Incorrect or expired verification code.");
      }

      const registerResponse = await fetch("/api/auth/email/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          setupToken: json.setupToken,
          password,
          passwordConfirm: password,
        }),
      });
      const registerJson = (await registerResponse.json()) as { error?: string };

      if (!registerResponse.ok) {
        throw new Error(registerJson.error ?? "Could not create your account.");
      }

      await finishSignIn(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect or expired verification code.");
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    setCode("");
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/email/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = (await response.json()) as {
        flow?: "login" | "signup";
        devCode?: string;
        error?: string;
      };

      if (!response.ok || json.flow !== "signup") {
        throw new Error(json.error ?? "Could not resend verification code.");
      }

      if (json.devCode) setDevCode(json.devCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend verification code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {step === "form" && (
        <>
          <label className="block text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            Email
            <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5">
              <Mail className="h-4 w-4 shrink-0 text-violet-400" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full bg-transparent text-sm text-zinc-100 outline-none"
              />
            </div>
          </label>

          {showPassword && (
            <label className="block text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
              Password
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5">
                <Lock className="h-4 w-4 shrink-0 text-violet-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete={showPassword ? "current-password" : "new-password"}
                  className="w-full bg-transparent text-sm text-zinc-100 outline-none"
                />
              </div>
            </label>
          )}

          <button
            type="button"
            onClick={submitForm}
            disabled={busy || email.trim().length < 5 || (showPassword && password.length < 8)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {showPassword ? "Continue" : "Continue"}
          </button>
        </>
      )}

      {step === "code" && (
        <>
          <p className="text-left text-sm text-zinc-400">
            We sent a 6-digit code to <span className="text-zinc-200">{email}</span>.
          </p>
          {devCode && (
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-left text-xs text-amber-200">
              Dev mode code: <span className="font-mono font-semibold">{devCode}</span>
            </div>
          )}
          <label className="block text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            Verification code
            <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5">
              <KeyRound className="h-4 w-4 shrink-0 text-violet-400" />
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="w-full bg-transparent text-sm tracking-[0.3em] text-zinc-100 outline-none"
              />
            </div>
          </label>
          <button
            type="button"
            onClick={submitCode}
            disabled={busy || code.length !== 6}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60",
            )}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </button>
          <button
            type="button"
            onClick={resendCode}
            disabled={busy}
            className="w-full text-sm text-zinc-500 transition hover:text-violet-300 disabled:opacity-60"
          >
            Resend code
          </button>
        </>
      )}

      {step !== "form" && (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStep("form");
            setShowPassword(true);
            setCode("");
            setDevCode(null);
          }}
          className="w-full text-sm text-zinc-500 transition hover:text-violet-300"
        >
          Back
        </button>
      )}

      {error && (
        <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-left text-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
