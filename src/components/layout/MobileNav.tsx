"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();

  return (
    <div className="mb-4 flex gap-2 lg:hidden">
      <NavLink href="/" active={pathname === "/"} icon={Shield} label="Trade" />
      <NavLink href="/vault" active={pathname.startsWith("/vault")} icon={Layers} label="My Vault" />
    </div>
  );
}

function NavLink({
  href,
  active,
  icon: Icon,
  label,
}: {
  href: string;
  active: boolean;
  icon: typeof Shield;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "font-bookmark inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition",
        active
          ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
          : "border-purple-900/25 text-zinc-500 hover:text-zinc-300",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}
