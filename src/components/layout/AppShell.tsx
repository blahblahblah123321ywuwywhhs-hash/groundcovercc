import { Suspense, ReactNode } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

function LoadingShell() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#030305] text-zinc-500">
      Loading…
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#030305] text-zinc-100">
      <Suspense fallback={<LoadingShell />}>
        <Sidebar />
      </Suspense>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        <main className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
