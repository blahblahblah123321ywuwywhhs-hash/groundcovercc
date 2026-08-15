"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Code2, LogOut, Settings, Shield, Sparkles, User } from "lucide-react";
import { RapDevVerificationDialog } from "@/components/auth/RapDevVerificationDialog";
import { enterRapDevMode, fetchRapDevAccess } from "@/lib/auth/rap-dev-access-client";
import { requestModeChange } from "@/lib/auth/mode-client";
import type { UserMode } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

export function UserMenu() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const mode = session?.user?.mode;
  const [showRapDevVerification, setShowRapDevVerification] = useState(false);

  const switchMode = async (nextMode: UserMode) => {
    if (mode === nextMode) return;

    if (nextMode === "dev") {
      if (session?.user?.isAdmin) {
        setShowRapDevVerification(true);
        return;
      }

      try {
        const access = session?.user?.rapDevApproved
          ? { approved: true, isAdmin: false }
          : await fetchRapDevAccess();

        if (access.approved) {
          await enterRapDevMode(update);
          router.push("/launch");
          router.refresh();
          return;
        }
      } catch {
        // Fall through to verification dialog.
      }

      setShowRapDevVerification(true);
      return;
    }

    try {
      await requestModeChange("user");
      await update({ mode: "user" });
      router.push("/");
      router.refresh();
    } catch {
      // Session update failed silently — user can retry
    }
  };

  return (
    <div className="flex items-center gap-2">
      {session?.user?.isAdmin && (
        <Link
          href="/admin"
          className="hidden rounded-lg border border-purple-900/30 bg-zinc-900/50 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:text-violet-300 sm:inline-flex sm:items-center sm:gap-1.5"
        >
          <Shield className="h-3.5 w-3.5" />
          Admin
        </Link>
      )}

      <div className="flex items-center gap-1 rounded-lg border border-purple-900/30 bg-zinc-900/50 p-1">
        <button
          type="button"
          onClick={() => switchMode("user")}
          className={cn(
            "font-boring-time inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition",
            mode === "user" || !mode
              ? "bg-violet-500/15 text-violet-300"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          <Sparkles className="h-3 w-3" />
          Fan
        </button>
        <button
          type="button"
          onClick={() => switchMode("dev")}
          className={cn(
            "font-boring-time inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition",
            mode === "dev"
              ? "bg-violet-500/15 text-violet-300"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          <Code2 className="h-3 w-3" />
          Rap Dev
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/50 px-2.5 py-1.5">
        <Link
          href="/profile/edit"
          className="group relative shrink-0"
          aria-label="Edit profile"
          title="Edit profile"
        >
          {session?.user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={session.user.image}
              alt={session?.user?.username ?? session?.user?.name ?? "Profile"}
              className="h-7 w-7 rounded-full ring-2 ring-transparent transition group-hover:ring-violet-500/50"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-800 ring-2 ring-transparent transition group-hover:ring-violet-500/50">
              <User className="h-4 w-4 text-zinc-500" />
            </span>
          )}
        </Link>
        <span className="hidden max-w-[120px] truncate text-xs text-zinc-400 md:inline">
          {session?.user?.username ?? session?.user?.name ?? "Account"}
        </span>
        <Link
          href="/settings"
          className="rounded-md p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-300"
          aria-label="Settings"
          title="Settings"
        >
          <Settings className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="rounded-md p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-300"
          aria-label="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>

      <RapDevVerificationDialog
        open={showRapDevVerification}
        onClose={() => setShowRapDevVerification(false)}
        onApproved={() => {
          router.push("/launch");
          router.refresh();
        }}
      />
    </div>
  );
}
