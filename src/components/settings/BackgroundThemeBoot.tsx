"use client";

import { useEffect } from "react";
import { applyBackgroundTheme } from "@/lib/settings/background-themes";
import { loadSettings } from "@/lib/settings/types";

/** Applies saved background theme before app settings context mounts. */
export function BackgroundThemeBoot() {
  useEffect(() => {
    const settings = loadSettings();
    applyBackgroundTheme(settings.backgroundTheme, settings.customBackgroundColor);
  }, []);

  return null;
}
