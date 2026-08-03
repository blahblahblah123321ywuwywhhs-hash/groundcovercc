"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Code2, LogOut, TrendingUp, User } from "lucide-react";
import { RapDevVerificationDialog } from "@/components/auth/RapDevVerificationDialog";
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
      setShowRapDevVerification(true);
      return;
    }

    try {
      await update({ mode: nextMode });
      router.push("/");
      router.refresh();
    } catch {
      // Session update failed silently — user can retry
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="hidden items-center gap-1 rounded-lg border border-purple-900/30 bg-zinc-900/50 p-1 sm:flex">
        <button
          type="button"
          onClick={() => switchMode("user")}
          className={cn(
            "font-boring-time inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition",
            mode === "user"
              ? "bg-violet-500/15 text-violet-300"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          <TrendingUp className="h-3 w-3" />
          User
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
        {session?.user?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={session.user.image}
            alt=""
            className="h-6 w-6 rounded-full"
            referrerPolicy="no-referrer"
          />
        ) : (
          <User className="h-4 w-4 text-zinc-500" />
        )}
        <span className="hidden max-w-[120px] truncate text-xs text-zinc-400 md:inline">
          {session?.user?.name ?? "Account"}
        </span>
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
      />
    </div>
  );
}
