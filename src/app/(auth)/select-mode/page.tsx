"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Code2, TrendingUp, Loader2 } from "lucide-react";
import { RapDevVerificationDialog } from "@/components/auth/RapDevVerificationDialog";
import { AccessStatusBanner } from "@/components/admin/AccessStatusBanner";
import { enterRapDevMode, fetchRapDevAccess } from "@/lib/auth/rap-dev-access-client";
import { requestModeChange } from "@/lib/auth/mode-client";
import type { UserMode } from "@/lib/auth/types";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

function scrubUrlBar() {
  if (typeof window === "undefined") return;
  if (window.location.search) {
    window.history.replaceState({}, "", window.location.pathname);
  }
}

const modes: {
  id: UserMode;
  title: string;
  description: string;
  icon: typeof TrendingUp;
}[] = [
  {
    id: "user",
    title: "User",
    description: "Discover tokens, view charts, and execute trades on Solana.",
    icon: TrendingUp,
  },
  {
    id: "dev",
    title: "Rap Dev",
    description: "Launch new tokens with fixed supply, vesting, and safeguards.",
    icon: Code2,
  },
];

export default function SelectModePage() {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const [loading, setLoading] = useState<UserMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRapDevVerification, setShowRapDevVerification] = useState(false);

  useEffect(() => {
    scrubUrlBar();
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.mode) {
      router.replace(session.user.mode === "dev" ? "/launch" : "/");
    }
  }, [status, session, router]);

  const chooseMode = async (mode: UserMode) => {
    if (mode === "dev") {
      setLoading("dev");
      setError(null);

      try {
        const access =
          session?.user?.isAdmin || session?.user?.rapDevApproved
            ? { approved: true, isAdmin: Boolean(session?.user?.isAdmin) }
            : await fetchRapDevAccess();

        if (access.approved) {
          try {
            await enterRapDevMode(update);
          } catch (err) {
            if (access.isAdmin) {
              router.replace("/launch");
              return;
            }
            throw err;
          }
          router.replace("/launch");
          return;
        }

        setLoading(null);
        setShowRapDevVerification(true);
      } catch (err) {
        setError(getErrorMessage(err));
        setLoading(null);
      }
      return;
    }

    setLoading(mode);
    setError(null);

    try {
      await requestModeChange("user");
      await update({ mode: "user" });
      router.replace("/");
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(null);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#030305] text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div
      className="select-none flex min-h-screen items-center justify-center bg-[#030305] px-4"
      onCopy={(event) => event.preventDefault()}
    >
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-zinc-100">
            Welcome{session?.user?.name ? `, ${session.user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Choose how you want to use GroundCover. You can switch modes later from
            the header.
          </p>
          {session?.user?.isAdmin && (
            <p className="mt-3 text-xs text-violet-300">
              Admin account detected — Rap Dev and{" "}
              <a href="/admin" className="underline hover:text-violet-200">
                /admin
              </a>{" "}
              are unlocked.
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {modes.map(({ id, title, description, icon: Icon }) => (
            <button
              key={id}
              type="button"
              disabled={loading !== null}
              onClick={() => chooseMode(id)}
              className={cn(
                "group rounded-2xl border border-purple-900/25 bg-[#0a0a0f] p-6 text-left transition",
                "hover:border-violet-500/40 hover:bg-violet-500/5",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 text-zinc-300 group-hover:bg-violet-500/15 group-hover:text-violet-300">
                {loading === id ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </div>
              <h2 className="font-boring-time text-2xl text-zinc-100">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-500">{description}</p>
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-center text-sm text-rose-300">
            {error}
          </p>
        )}

        <AccessStatusBanner />
      </div>

      <RapDevVerificationDialog
        open={showRapDevVerification}
        onClose={() => setShowRapDevVerification(false)}
        onApproved={() => {
          router.replace("/launch");
        }}
      />
    </div>
  );
}
