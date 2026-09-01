"use client";

import { SiteSocialLinks } from "@/components/layout/SiteSocialLinks";
import { cn } from "@/lib/utils";

/** @deprecated Use SiteSocialLinks — kept for demo panel embeds. */
export function DemoSocialLogos({
  className,
  inline = false,
}: {
  className?: string;
  inline?: boolean;
}) {
  return (
    <div className={cn(inline ? "shrink-0" : "shrink-0 border-t border-zinc-600/50 px-2 py-1", className)}>
      <SiteSocialLinks align={inline ? "end" : "center"} />
    </div>
  );
}
