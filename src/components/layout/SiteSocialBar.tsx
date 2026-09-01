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
        "shrink-0 border-t border-purple-900/25 bg-app-panel px-4 py-1.5",
        fixed &&
          "fixed inset-x-0 bottom-0 z-20 border-purple-900/30 bg-[#0a0a0f]/95 backdrop-blur-xl",
        fixed && isNative && "bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-0",
        isNative &&
          !fixed &&
          "fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 border-purple-900/30 bg-app-panel/95 backdrop-blur-xl lg:relative lg:bottom-auto lg:z-auto lg:backdrop-blur-none",
        className,
      )}
      aria-label="GroundCover social links"
    >
      <SiteSocialLinks align="end" />
    </footer>
  );
}
