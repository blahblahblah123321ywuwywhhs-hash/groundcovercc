"use client";

import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Sidebar, SidebarRevealButton } from "./Sidebar";
import { useSidebarAutoHide } from "./useSidebarAutoHide";

function LoadingShell() {
  return (
    <div className="flex h-dvh items-center justify-center bg-[#030305] text-zinc-500">
      Loading…
    </div>
  );
}

function AppShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const sidebar = useSidebarAutoHide();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0 });
  }, [pathname]);

  return (
    <div className="flex h-dvh overflow-hidden bg-[#030305] text-zinc-100">
      <Sidebar {...sidebar} />

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col transition-[margin] duration-300 ease-out">
        <SidebarRevealButton visible={sidebar.visible} showSidebar={sidebar.showSidebar} />
        <Header />
        <main
          ref={mainRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4 lg:p-6"
        >
          {children}
        </main>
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
