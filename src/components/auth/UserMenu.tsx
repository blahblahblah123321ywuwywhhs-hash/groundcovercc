"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Code2, LogOut, Music2, Settings, Shield, Sparkles, User } from "lucide-react";
import { RapDevVerificationDialog } from "@/components/auth/RapDevVerificationDialog";
import { enterRapDevMode, fetchRapDevAccess } from "@/lib/auth/rap-dev-access-client";
import { requestModeChange } from "@/lib/auth/mode-client";
import type { CreatorRole } from "@/lib/users/types";
import { cn } from "@/lib/utils";

type RoleView = "fan" | "rapper" | "producer";

function resolveRoleView(
  mode: string | null | undefined,
  creatorRole: CreatorRole | null | undefined,
): RoleView {
  if (mode !== "dev") return "fan";
  if (creatorRole === "producer") return "producer";
  return "rapper";
}

export function UserMenu() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const mode = session?.user?.mode;
  const isAdmin = Boolean(session?.user?.isAdmin);
  const creatorRole = session?.user?.creatorRole ?? null;
  const activeRole = useMemo(() => resolveRoleView(mode, creatorRole), [mode, creatorRole]);
  const [showRapDevVerification, setShowRapDevVerification] = useState(false);
  const [verificationRole, setVerificationRole] = useState<CreatorRole>("rapper");

  const setCreatorRole = async (role: CreatorRole) => {
    await fetch("/api/users/creator-role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorRole: role }),
    });
  };

  const switchToFan = async () => {
    if (activeRole === "fan") return;

    try {
      await requestModeChange("user");
      await update({ mode: "user" });
      router.push("/market");
      router.refresh();
    } catch {
      // User can retry.
    }
  };

  const switchToRapper = async () => {
    if (activeRole === "rapper") return;

    if (isAdmin) {
      await setCreatorRole("rapper");
      await enterRapDevMode(update);
      router.push("/launch");
      router.refresh();
      return;
    }

    setVerificationRole("rapper");
    if (session?.user?.rapDevApproved) {
      await setCreatorRole("rapper");
      await enterRapDevMode(update);
      router.push("/launch");
      router.refresh();
      return;
    }

    try {
      const access = await fetchRapDevAccess();
      if (access.approved) {
        await setCreatorRole("rapper");
        await enterRapDevMode(update);
        router.push("/launch");
        router.refresh();
        return;
      }
    } catch {
      // Fall through to verification dialog.
    }

    setShowRapDevVerification(true);
  };

  const switchToProducer = async () => {
    if (activeRole === "producer") return;

    if (isAdmin) {
      await setCreatorRole("producer");
      await enterRapDevMode(update);
      router.push("/beat-drops");
      router.refresh();
      return;
    }

    setVerificationRole("producer");
    if (session?.user?.rapDevApproved) {
      await setCreatorRole("producer");
      await enterRapDevMode(update);
      router.push("/beat-drops");
      router.refresh();
      return;
    }

    try {
      const access = await fetchRapDevAccess();
      if (access.approved) {
        await setCreatorRole("producer");
        await enterRapDevMode(update);
        router.push("/beat-drops");
        router.refresh();
        return;
      }
    } catch {
      // Fall through to verification dialog.
    }

    setShowRapDevVerification(true);
  };

  const roleButtonClass = (role: RoleView) =>
    cn(
      "font-boring-time inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition",
      activeRole === role
        ? "bg-violet-500/15 text-violet-300"
        : "text-zinc-500 hover:text-zinc-300",
    );

  const roleBadgeClass =
    "font-boring-time inline-flex items-center gap-1.5 rounded-md bg-violet-500/15 px-2.5 py-1 text-sm text-violet-300";

  return (
    <div className="flex items-center gap-2">
      {isAdmin && (
        <Link
          href="/admin"
          className="hidden rounded-lg border border-purple-900/30 bg-zinc-900/50 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:text-violet-300 sm:inline-flex sm:items-center sm:gap-1.5"
        >
          <Shield className="h-3.5 w-3.5" />
          Admin
        </Link>
      )}

      <div className="flex items-center gap-1 rounded-lg border border-purple-900/30 bg-zinc-900/50 p-1">
        {isAdmin ? (
          <>
            <button type="button" onClick={switchToFan} className={roleButtonClass("fan")}>
              <Sparkles className="h-3 w-3" />
              Fan
            </button>
            <button type="button" onClick={switchToRapper} className={roleButtonClass("rapper")}>
              <Code2 className="h-3 w-3" />
              Rap Dev
            </button>
            <button type="button" onClick={switchToProducer} className={roleButtonClass("producer")}>
              <Music2 className="h-3 w-3" />
              Producer
            </button>
          </>
        ) : activeRole === "fan" ? (
          <span className={roleBadgeClass}>
            <Sparkles className="h-3 w-3" />
            Fan
          </span>
        ) : activeRole === "producer" ? (
          <span className={roleBadgeClass}>
            <Music2 className="h-3 w-3" />
            Producer
          </span>
        ) : (
          <span className={roleBadgeClass}>
            <Code2 className="h-3 w-3" />
            Rap Dev
          </span>
        )}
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
        creatorRole={verificationRole}
        onClose={() => setShowRapDevVerification(false)}
        onApproved={() => {
          router.push(verificationRole === "producer" ? "/beat-drops" : "/launch");
          router.refresh();
        }}
      />
    </div>
  );
}
