"use client";

import Image from "next/image";
import {
  BRAND_LOGOS,
  resolveBrandLogoVariant,
  type BrandLogoVariant,
} from "@/lib/brand/logos";
import { useExperience } from "@/lib/experience/useExperience";
import { BRAND_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  sidebar: "h-16 w-16 rounded-xl",
  sidebarDev: "h-11 w-11 rounded-lg",
  login: "h-44 w-44 rounded-3xl sm:h-52 sm:w-52",
  landing: "h-56 w-56 rounded-[2rem] sm:h-64 sm:w-64",
  mobileNav: "h-9 w-9 rounded-lg",
} as const;

const IMAGE_SCALE: Record<BrandLogoVariant, Record<keyof typeof SIZE_CLASSES, string>> = {
  web: {
    sidebar: "scale-[1.35]",
    sidebarDev: "scale-[1.35]",
    login: "scale-[1.55]",
    landing: "scale-[1.55]",
    mobileNav: "scale-[1.25]",
  },
  mobile: {
    sidebar: "scale-[1.2]",
    sidebarDev: "scale-[1.15]",
    login: "scale-[1.35]",
    landing: "scale-[1.35]",
    mobileNav: "scale-[1.1]",
  },
};

interface BrandLogoProps {
  size?: keyof typeof SIZE_CLASSES;
  variant?: BrandLogoVariant | "auto";
  priority?: boolean;
  className?: string;
  /** Force mobile mark on desktop (e.g. compact header) */
  preferMobile?: boolean;
}

export function BrandLogo({
  size = "sidebar",
  variant = "auto",
  priority = false,
  className,
  preferMobile = false,
}: BrandLogoProps) {
  const { isNative, isMobileWeb } = useExperience();
  const resolved = resolveBrandLogoVariant({
    variant,
    isNative,
    isMobileWeb,
    preferMobile,
  });
  const asset = BRAND_LOGOS[resolved];

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden",
        SIZE_CLASSES[size],
        className,
      )}
    >
      <Image
        src={asset.src}
        alt={BRAND_NAME}
        fill
        priority={priority}
        className={cn("object-cover", IMAGE_SCALE[resolved][size])}
      />
    </div>
  );
}
