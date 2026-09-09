"use client";

import { SiteSocialLinks } from "@/components/layout/SiteSocialLinks";
import { useExperience } from "@/lib/experience/useExperience";
import { cn } from "@/lib/utils";

export function SiteSocialBar({
  className,
  fixed = false,
}: {
  className?: string;
  /** Pin to viewport bottom (login, landing). */
  fixed?: boolean;
}) {
  const { isNative } = useExperience();

  return (
    <footer
      className={cn(
        "shrink-0 border-t border-zinc-800/40 px-4 py-1.5",
        fixed &&
          "fixed inset-x-0 bottom-0 z-20 border-zinc-800/50",
        fixed && isNative && "bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-0",
        isNative &&
          !fixed &&
          "fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 border-zinc-800/50 lg:relative lg:bottom-auto lg:z-auto",
        className,
      )}
      aria-label="GroundCover footer"
    >
      <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5">
        <p className="text-[10px] leading-none text-zinc-600">
          <span aria-hidden>©</span> 2026 GroundCover<span aria-hidden>™</span>
        </p>
        <SiteSocialLinks align="end" />
      </div>
    </footer>
  );
}
