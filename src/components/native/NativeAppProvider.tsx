"use client";

import { useEffect } from "react";
import { useIsNativeApp } from "@/lib/native/platform";

export function NativeAppProvider({ children }: { children: React.ReactNode }) {
  const native = useIsNativeApp();

  useEffect(() => {
    if (!native) return;

    document.documentElement.classList.add("native-app");
    document.body.dataset.platform = "ios-companion";

    void import("@capacitor/status-bar").then(({ StatusBar, Style }) => {
      void StatusBar.setStyle({ style: Style.Dark });
      void StatusBar.setBackgroundColor({ color: "#0c0c0c" });
    });
  }, [native]);

  return children;
}
