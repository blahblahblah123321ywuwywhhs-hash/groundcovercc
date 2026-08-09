"use client";

import { useEffect, type RefObject } from "react";

const AUTO_HIDE_MS = 2000;

export function useAutoHideScrollbar(
  ref: RefObject<HTMLElement | null>,
  delayMs = AUTO_HIDE_MS,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;

    const element = ref.current;
    if (!element) return;

    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const reveal = () => {
      element.classList.add("scrollbar-visible");
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        element.classList.remove("scrollbar-visible");
      }, delayMs);
    };

    const onScroll = () => reveal();

    element.addEventListener("scroll", onScroll, { passive: true });
    element.addEventListener("wheel", onScroll, { passive: true });
    element.addEventListener("mouseenter", reveal);
    element.addEventListener("touchstart", reveal, { passive: true });

    return () => {
      element.removeEventListener("scroll", onScroll);
      element.removeEventListener("wheel", onScroll);
      element.removeEventListener("mouseenter", reveal);
      element.removeEventListener("touchstart", reveal);
      if (hideTimer) clearTimeout(hideTimer);
      element.classList.remove("scrollbar-visible");
    };
  }, [ref, delayMs, enabled]);
}
