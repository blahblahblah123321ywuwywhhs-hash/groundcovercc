"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function SettingsSectionRedirect({ section }: { section: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/settings#${section}`);
  }, [router, section]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-zinc-500">
      Opening settings…
    </div>
  );
}
