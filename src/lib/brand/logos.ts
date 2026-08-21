/** Brand mark paths — swap PNGs in public/brand/ without code changes. */
export type BrandLogoVariant = "web" | "mobile";

export const BRAND_LOGOS: Record<BrandLogoVariant, { src: string; label: string }> = {
  web: {
    src: "/brand/groundcover-logo-web.png",
    label: "GroundCover web logo",
  },
  mobile: {
    src: "/brand/groundcover-logo-mobile.png",
    label: "GroundCover mobile logo",
  },
};

/** @deprecated Use BRAND_LOGOS.web.src — kept for old links */
export const LEGACY_BRAND_LOGO = "/brand/groundcover-logo.png";

export function resolveBrandLogoVariant(params: {
  variant: BrandLogoVariant | "auto";
  isNative: boolean;
  isMobileWeb: boolean;
  preferMobile?: boolean;
}): BrandLogoVariant {
  if (params.variant !== "auto") return params.variant;
  if (params.preferMobile || params.isNative || params.isMobileWeb) return "mobile";
  return "web";
}
