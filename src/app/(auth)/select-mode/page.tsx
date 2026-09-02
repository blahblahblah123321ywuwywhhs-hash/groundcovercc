"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Code2, Loader2, Music2, Sparkles } from "lucide-react";
import { RapDevVerificationDialog } from "@/components/auth/RapDevVerificationDialog";
import { enterRapDevMode, fetchRapDevAccess } from "@/lib/auth/rap-dev-access-client";
import { requestModeChange } from "@/lib/auth/mode-client";
import { getErrorMessage } from "@/lib/errors";
import type { CreatorRole } from "@/lib/users/types";
import { cn } from "@/lib/utils";

function scrubUrlBar() {
  if (typeof window === "undefined") return;
  if (window.location.search) {
    window.history.replaceState({}, "", window.location.pathname);
  }
}

export default function SelectModePage() {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRapDevVerification, setShowRapDevVerification] = useState(false);
  const [devDestination, setDevDestination] = useState<"/launch" | "/beat-drops">("/launch");
  const [verificationRole, setVerificationRole] = useState<CreatorRole>("rapper");

  useEffect(() => {
    scrubUrlBar();
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.mode === "dev") {
      const destination =
        session.user.creatorRole === "producer" ? "/beat-drops" : "/launch";
      router.replace(destination);
    }
  }, [status, session, router]);

  const setCreatorRole = async (creatorRole: CreatorRole) => {
    await fetch("/api/users/creator-role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorRole }),
    });
    await update({ mode: session?.user?.mode ?? "user" });
  };

  const startDevFlow = async (destination: "/launch" | "/beat-drops") => {
    const creatorRole: CreatorRole = destination === "/beat-drops" ? "producer" : "rapper";
    setLoading(true);
    setError(null);
    setDevDestination(destination);
    setVerificationRole(creatorRole);

    try {
      await setCreatorRole(creatorRole);

      const access =
        session?.user?.isAdmin || session?.user?.rapDevApproved
          ? { approved: true, isAdmin: Boolean(session?.user?.isAdmin) }
          : await fetchRapDevAccess();

      if (access.approved && !access.isAdmin) {
        await enterRapDevMode(update);
        router.replace(destination);
        return;
      }

      setLoading(false);
      setShowRapDevVerification(true);
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  const continueAsFan = async () => {
    if (session?.user?.mode === "user" || !session?.user?.mode) {
      router.replace("/");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await requestModeChange("user");
      await update({ mode: "user" });
      router.replace("/");
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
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
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-zinc-100">
            Welcome{session?.user?.name ? `, ${session.user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Most people are here to follow artists and discover coins.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={continueAsFan}
          className={cn(
            "mb-4 flex w-full items-center gap-4 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-6 text-left transition",
            "hover:border-violet-500/50 hover:bg-violet-500/15 disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Sparkles className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 className="font-boring-time text-2xl text-zinc-100">Continue as a fan</h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-500">
              Discover rapper coins, follow drops, and stack what you like.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => startDevFlow("/launch")}
          className={cn(
            "mb-4 flex w-full items-center gap-4 rounded-2xl border border-purple-900/25 bg-[#0a0a0f] p-5 text-left transition",
            "hover:border-violet-500/30 hover:bg-violet-500/5 disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400">
            <Code2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-boring-time text-base text-zinc-200">I'm a rapper</h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Launch tokens, drop snippets and run premieres.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => startDevFlow("/beat-drops")}
          className={cn(
            "flex w-full items-center gap-4 rounded-2xl border border-purple-900/25 bg-[#0a0a0f] p-5 text-left transition",
            "hover:border-violet-500/30 hover:bg-violet-500/5 disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400">
            <Music2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-boring-time text-base text-zinc-200">I'm a producer</h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Drop beats for fans to bid on.
            </p>
          </div>
        </button>

        <p className="mt-6 text-center text-xs text-zinc-600">
          Not sure?{" "}
          <Link href="/market" className="text-violet-400 hover:underline">
            Skip and explore
          </Link>
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-center text-sm text-rose-300">
            {error}
          </p>
        )}
      </div>

      <RapDevVerificationDialog
        open={showRapDevVerification}
        creatorRole={verificationRole}
        onClose={() => setShowRapDevVerification(false)}
        onApproved={() => {
          router.replace(devDestination);
        }}
      />
    </div>
  );
}
