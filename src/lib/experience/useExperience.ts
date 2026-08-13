"use client";

import { useEffect, useState } from "react";
import { useIsNativeApp } from "@/lib/native/platform";

/** Native app + mobile web = fan-simple. Desktop web = slightly more advanced. */
export function useExperience() {
  const isNative = useIsNativeApp();
  const [isDesktopWeb, setIsDesktopWeb] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktopWeb(!isNative && media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [isNative]);

  const isFanSimple = isNative || !isDesktopWeb;

  return {
    isNative,
    isDesktopWeb,
    isFanSimple,
    isMobileWeb: !isNative && !isDesktopWeb,
  };
}
