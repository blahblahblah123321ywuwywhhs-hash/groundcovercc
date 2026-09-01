"use client";

import { useEffect } from "react";
import { applyTerminalTheme } from "@/lib/settings/terminal-theme";
import { loadSettings } from "@/lib/settings/types";

/** Applies saved theme before app settings context mounts. */
export function BackgroundThemeBoot() {
  useEffect(() => {
    const settings = loadSettings();
    applyTerminalTheme(settings.terminalTheme);
  }, []);

  return null;
}
