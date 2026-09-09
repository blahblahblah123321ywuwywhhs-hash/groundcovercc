"use client";

import Image from "next/image";
import { BRAND_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

const MARK_SRC = "/brand/groundcover-mark.png";

interface BrandWordmarkProps {
  compact?: boolean;
  /** Shown under the brand name — e.g. Rap Dev */
  tagline?: string;
  /** Italicize tagline (used for Rap Dev) */
  taglineItalic?: boolean;
  /** Text colors for light vs dark backgrounds */
  tone?: "light" | "dark";
  className?: string;
}

export function BrandWordmark({
  compact = false,
  tagline,
  taglineItalic = false,
  tone = "light",
  className,
}: BrandWordmarkProps) {
  const iconSize = compact ? "h-11 w-11" : "h-14 w-14";
  const markSize = compact ? "h-11 w-[5.5rem]" : "h-14 w-[7rem]";
  const titleClass = tone === "dark" ? "text-zinc-950" : "text-zinc-100";
  const taglineClass = tone === "dark" ? "text-zinc-700" : "text-zinc-500";

  return (
    <div className={cn("flex min-w-0 items-center", compact ? "gap-3" : "gap-3.5", className)}>
      <div className={cn("relative shrink-0 overflow-hidden", iconSize)} aria-hidden>
        <Image
          src={MARK_SRC}
          alt=""
          width={160}
          height={64}
          priority
          className={cn("max-w-none object-left object-contain", markSize)}
        />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "font-trebuc truncate leading-tight",
            titleClass,
            compact ? "text-base" : "text-lg",
          )}
        >
          {BRAND_NAME}
        </p>
        {tagline && (
          <p
            className={cn(
              "font-trebuc truncate leading-tight",
              taglineClass,
              taglineItalic && "italic",
              compact ? "text-sm" : "text-base",
            )}
          >
            {tagline}
          </p>
        )}
      </div>
    </div>
  );
}

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  priority?: boolean;
}

export function BrandMark({ size = "md", className, priority = false }: BrandMarkProps) {
  const sizes = {
    sm: "h-9 w-[4.5rem]",
    md: "h-11 w-[5.5rem]",
    lg: "h-16 w-40",
  };

  return (
    <div className={cn("relative shrink-0 overflow-hidden", sizes[size], className)}>
      <Image
        src={MARK_SRC}
        alt={BRAND_NAME}
        width={320}
        height={128}
        priority={priority}
        className={cn("max-w-none object-left object-contain", sizes[size])}
      />
    </div>
  );
}
