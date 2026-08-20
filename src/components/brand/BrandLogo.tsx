import Image from "next/image";
import { cn } from "@/lib/utils";
import { BRAND_NAME } from "@/lib/constants";

const SIZE_CLASSES = {
  sidebar: "h-16 w-16 rounded-xl",
  sidebarDev: "h-11 w-11 rounded-lg",
  login: "h-44 w-44 rounded-3xl sm:h-52 sm:w-52",
  landing: "h-56 w-56 rounded-[2rem] sm:h-64 sm:w-64",
} as const;

const IMAGE_SCALE = {
  sidebar: "scale-[1.35]",
  sidebarDev: "scale-[1.35]",
  login: "scale-[1.55]",
  landing: "scale-[1.55]",
} as const;

interface BrandLogoProps {
  size?: keyof typeof SIZE_CLASSES;
  priority?: boolean;
  className?: string;
}

export function BrandLogo({ size = "sidebar", priority = false, className }: BrandLogoProps) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden",
        SIZE_CLASSES[size],
        className,
      )}
    >
      <Image
        src="/brand/groundcover-logo.png"
        alt={BRAND_NAME}
        fill
        priority={priority}
        className={cn("object-cover", IMAGE_SCALE[size])}
      />
    </div>
  );
}
