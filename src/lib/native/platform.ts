"use client";

import { useEffect, useState } from "react";

export function getAppServerUrl(): string {
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  }
  return window.location.origin;
}

export function isNativePlatform(): boolean {
  if (typeof window === "undefined") return false;

  const capacitor = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } })
    .Capacitor;
  return capacitor?.isNativePlatform?.() ?? false;
}

export function useIsNativeApp(): boolean {
  const [native, setNative] = useState(false);

  useEffect(() => {
    void import("@capacitor/core").then(({ Capacitor }) => {
      setNative(Capacitor.isNativePlatform());
    });
  }, []);

  return native;
}

export async function openExternalUrl(url: string): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url, presentationStyle: "fullscreen" });
      return;
    }
  } catch {
    // Fall through to browser tab
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

export function buildJupiterSwapUrl(outputMint: string, inputMint?: string): string {
  const input = inputMint ?? "So11111111111111111111111111111111111111112";
  return `https://jup.ag/swap/${input}-${outputMint}`;
}

export function buildDexScreenerUrl(poolOrMint: string): string {
  return `https://dexscreener.com/solana/${poolOrMint}`;
}
