"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, Mail, Lock, KeyRound } from "lucide-react";
import { cn } from "@/lib/utils";

type Step = "email" | "code" | "password" | "confirm" | "login";

export function EmailLoginWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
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

    router.push("/select-mode");
    router.refresh();
  };

  const submitEmail = async () => {
    setBusy(true);
    setError(null);
    setDevCode(null);

    try {
      const response = await fetch("/api/auth/email/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        devCode?: string;
        error?: string;
      };

      if (!response.ok || !json.ok) {
        throw new Error(json.error ?? "Could not continue with that email.");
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

      setSetupToken(json.setupToken);
      setStep("password");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect or expired verification code.");
    } finally {
      setBusy(false);
    }
  };

  const submitPassword = () => {
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setStep("confirm");
  };

  const submitConfirm = async () => {
    setError(null);

    if (password !== passwordConfirm) {
      setError("Passwords do not match.");
      return;
    }

    if (!setupToken) {
      setError("Your verification session expired. Request a new code.");
      setStep("email");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/auth/email/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          setupToken,
          password,
          passwordConfirm,
        }),
      });
      const json = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(json.error ?? "Could not create your account.");
      }

      await finishSignIn(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your account.");
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = async () => {
    setBusy(true);
    setError(null);

    try {
      await finishSignIn(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    setCode("");
    await submitEmail();
  };

  return (
    <div className="space-y-4">
      {step === "email" && (
        <>
          <p className="text-left text-sm text-zinc-400">
            New here? Enter your email and we&apos;ll send a verification code. Already have a
            password? You can sign in on the next step.
          </p>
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
          <button
            type="button"
            onClick={submitEmail}
            disabled={busy || email.trim().length < 5}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Continue with email
          </button>
        </>
      )}

      {step === "code" && (
        <>
          <p className="text-left text-sm text-zinc-400">
            If you&apos;re creating an account, enter the 6-digit code we sent to{" "}
            <span className="text-zinc-200">{email}</span>.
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
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Verify code
          </button>
          <button
            type="button"
            onClick={resendCode}
            disabled={busy}
            className="w-full text-sm text-zinc-500 transition hover:text-violet-300 disabled:opacity-60"
          >
            Resend code
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setCode("");
              setStep("login");
            }}
            className="w-full text-sm text-violet-400 transition hover:text-violet-300"
          >
            I already have a password — sign in
          </button>
        </>
      )}

      {step === "password" && (
        <>
          <p className="text-left text-sm text-zinc-400">Create a password for your account.</p>
          <label className="block text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            Password
            <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5">
              <Lock className="h-4 w-4 shrink-0 text-violet-400" />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                className="w-full bg-transparent text-sm text-zinc-100 outline-none"
              />
            </div>
          </label>
          <button
            type="button"
            onClick={submitPassword}
            disabled={password.length < 8}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60"
          >
            Continue
          </button>
        </>
      )}

      {step === "confirm" && (
        <>
          <p className="text-left text-sm text-zinc-400">Type your password again to confirm.</p>
          <label className="block text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            Confirm password
            <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5">
              <Lock className="h-4 w-4 shrink-0 text-violet-400" />
              <input
                type="password"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                placeholder="Repeat password"
                autoComplete="new-password"
                className="w-full bg-transparent text-sm text-zinc-100 outline-none"
              />
            </div>
          </label>
          <button
            type="button"
            onClick={submitConfirm}
            disabled={busy || passwordConfirm.length < 8}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60",
            )}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </button>
        </>
      )}

      {step === "login" && (
        <>
          <p className="text-left text-sm text-zinc-400">
            Welcome back. Enter your password for <span className="text-zinc-200">{email}</span>.
          </p>
          <label className="block text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            Password
            <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5">
              <Lock className="h-4 w-4 shrink-0 text-violet-400" />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                autoComplete="current-password"
                className="w-full bg-transparent text-sm text-zinc-100 outline-none"
              />
            </div>
          </label>
          <button
            type="button"
            onClick={submitLogin}
            disabled={busy || password.length < 1}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign in
          </button>
        </>
      )}

      {step !== "email" && (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStep("email");
            setCode("");
            setPassword("");
            setPasswordConfirm("");
            setSetupToken(null);
            setDevCode(null);
          }}
          className="w-full text-sm text-zinc-500 transition hover:text-violet-300"
        >
          Use a different email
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
