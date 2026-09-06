"use client";

import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FanExperienceShell } from "./FanExperienceShell";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { SiteSocialBar } from "./SiteSocialBar";
import { useExperience } from "@/lib/experience/useExperience";
import { cn } from "@/lib/utils";
import { useAutoHideScrollbar } from "./useAutoHideScrollbar";
import { useSidebarToggle } from "./useSidebarToggle";

function LoadingShell() {
  return (
    <div className="flex h-dvh items-center justify-center bg-background text-zinc-500">
      Loading…
    </div>
  );
}

function AppShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const sidebar = useSidebarToggle();
  const { isNative } = useExperience();
  const isDemoPage = pathname === "/demo";
  const isMarketPage = pathname === "/market";
  const hideScrollbar =
    isDemoPage || isMarketPage || pathname === "/trade" || pathname.startsWith("/trade/");

  useAutoHideScrollbar(mainRef, undefined, !hideScrollbar);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0 });
  }, [pathname]);

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-zinc-100">
      <Sidebar {...sidebar} />
      <FanExperienceShell />

      <div className="app-main-column relative flex min-h-0 min-w-0 flex-1 flex-col">
        <Header />
        <main
          ref={mainRef}
          className={cn(
            "app-main-scroll min-h-0 flex-1 bg-background",
            isDemoPage || isMarketPage
              ? "overflow-hidden p-0"
              : "overflow-y-auto overscroll-y-contain p-4 lg:p-6",
            hideScrollbar ? "scrollbar-none" : "main-auto-scrollbar",
            isNative && !isDemoPage && "native-main-padding pb-24",
          )}
        >
          {children}
        </main>
        <SiteSocialBar />
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingShell />}>
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}
